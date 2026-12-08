"""Pluggable LLM layer.

Providers only translate prompts to an API call and back. Interview logic
lives in the services and works with no provider configured, using local
heuristics so the platform is testable without external keys.
"""

from __future__ import annotations

import json
import logging
from abc import ABC, abstractmethod
from functools import lru_cache

import httpx

from app.core.config import Settings, settings

logger = logging.getLogger(__name__)


class LLMError(RuntimeError):
    """Raised when an upstream LLM call fails."""


class BaseLLMProvider(ABC):
    name: str = "base"

    @abstractmethod
    async def complete_json(self, system_prompt: str, user_prompt: str) -> dict:
        ...

    @abstractmethod
    async def complete_text(self, system_prompt: str, user_prompt: str) -> str:
        ...


class MockLLMProvider(BaseLLMProvider):
    """No-network provider. The service layer falls back to local logic."""

    name = "mock"

    async def complete_json(self, system_prompt: str, user_prompt: str) -> dict:
        raise LLMError("Mock provider does not generate content")

    async def complete_text(self, system_prompt: str, user_prompt: str) -> str:
        raise LLMError("Mock provider does not generate content")


class OpenAICompatibleProvider(BaseLLMProvider):
    """Works with the OpenAI API and any compatible chat-completions endpoint."""

    name = "openai"

    def __init__(self, api_key: str, base_url: str, model: str, timeout: float = 45.0) -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.timeout = timeout

    async def _chat(self, messages: list[dict[str, str]], json_mode: bool) -> str:
        payload: dict = {
            "model": self.model,
            "messages": messages,
            "temperature": 0.4,
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
                response.raise_for_status()
                data = response.json()
        except httpx.HTTPStatusError as exc:
            raise LLMError(f"LLM request failed with status {exc.response.status_code}") from exc
        except (httpx.HTTPError, ValueError) as exc:
            raise LLMError(f"LLM request failed: {exc}") from exc

        try:
            content = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise LLMError("Unexpected LLM response shape") from exc

        if not isinstance(content, str) or not content.strip():
            raise LLMError("Empty LLM response")
        return content.strip()

    async def complete_json(self, system_prompt: str, user_prompt: str) -> dict:
        content = await self._chat(
            [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            json_mode=True,
        )
        cleaned = content.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
        try:
            parsed = json.loads(cleaned)
        except json.JSONDecodeError as exc:
            raise LLMError("LLM did not return valid JSON") from exc
        if not isinstance(parsed, dict):
            raise LLMError("LLM JSON payload was not an object")
        return parsed

    async def complete_text(self, system_prompt: str, user_prompt: str) -> str:
        return await self._chat(
            [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            json_mode=False,
        )


class LLMService:
    """High level, failure-tolerant facade used by the interview engine."""

    def __init__(self, app_settings: Settings | None = None) -> None:
        self.settings = app_settings or settings
        self.provider = self._build_provider()

    def _build_provider(self) -> BaseLLMProvider:
        provider = self.settings.LLM_PROVIDER
        if provider == "openai" and self.settings.OPENAI_API_KEY:
            return OpenAICompatibleProvider(
                api_key=self.settings.OPENAI_API_KEY,
                base_url=self.settings.OPENAI_BASE_URL,
                model=self.settings.LLM_MODEL,
            )
        if provider != "mock":
            logger.warning("LLM provider '%s' is unavailable; using local heuristics", provider)
        return MockLLMProvider()

    @property
    def provider_name(self) -> str:
        return self.provider.name

    @property
    def is_live(self) -> bool:
        return self.provider.name != "mock"

    async def complete_json(self, system_prompt: str, user_prompt: str) -> dict | None:
        if not self.is_live:
            return None
        try:
            return await self.provider.complete_json(system_prompt, user_prompt)
        except LLMError as exc:
            logger.warning("LLM JSON call failed, using fallback: %s", exc)
            return None

    async def complete_text(self, system_prompt: str, user_prompt: str) -> str | None:
        if not self.is_live:
            return None
        try:
            return await self.provider.complete_text(system_prompt, user_prompt)
        except LLMError as exc:
            logger.warning("LLM text call failed, using fallback: %s", exc)
            return None


@lru_cache
def get_llm_service() -> LLMService:
    return LLMService()
