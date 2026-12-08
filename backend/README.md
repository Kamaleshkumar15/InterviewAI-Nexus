# InterviewAI — Backend

FastAPI backend for **InterviewAI**, an AI-powered video interview practice platform.
It handles authentication, interview configuration and lifecycle, an AI interview
engine with follow-up questions and scoring, speech in/out, evaluation reports,
history and analytics.

The React frontend is a separate project; this service is CORS-enabled for
`http://localhost:5173` and returns JSON for every REST endpoint.

---

## 1. Stack

| Concern | Choice |
|---|---|
| Runtime | Python 3.11+ |
| Framework | FastAPI + Uvicorn |
| Database | PostgreSQL (SQLAlchemy 2.0 ORM); SQLite for zero-setup local dev/tests |
| Validation | Pydantic v2 + pydantic-settings |
| Auth | JWT (PyJWT) + bcrypt password hashing (Passlib) |
| Realtime | FastAPI WebSockets |
| LLM | OpenAI-compatible chat completions, behind a provider interface |
| Speech-to-text | OpenAI Whisper API |
| Text-to-speech | ElevenLabs |
| Live voice interviewer | ElevenLabs Conversational AI agent (server-issued signed URLs) |

The LLM/voice integrations are optional at runtime: without API keys the interview
engine still works end to end using deterministic, answer-grounded scoring.

---

## 2. Project structure

```
backend/
  app/
    main.py                 # App factory, CORS, routers, error handlers, lifespan
    core/
      config.py             # Environment-driven settings
      security.py           # bcrypt hashing + JWT create/decode
    database/
      base.py               # Declarative Base
      connection.py         # Engine, SessionLocal, get_db, init_db
    models/                 # users, user_profiles, interviews, questions,
                            # answers, results, feedback
    schemas/                # Pydantic request/response models
    routes/
      auth.py profile.py interviews.py ai.py voice.py results.py
      analytics.py websocket.py
    services/
      llm_service.py        # Provider interface (OpenAI-compatible, mock)
      prompts.py            # Interviewer prompt templates
      interview_service.py  # Lifecycle, question flow, follow-ups, answers
      evaluation_service.py # Heuristics + LLM merge, report generation
      speech_service.py     # Whisper transcription
      voice_service.py      # ElevenLabs synthesis
      analytics_service.py  # Dashboard/performance aggregation
    data/question_bank.py   # Curated role/type question bank
    utils/                  # Auth deps, serializers, errors
  tests/                    # pytest suite (30 tests, SQLite)
  scripts/smoke_test.py     # HTTP smoke test against a running server
  requirements.txt
  .env.example
  README.md
```

---

## 3. Setup

```bash
cd backend
python -m venv .venv

# Windows (Git Bash)
source .venv/Scripts/activate
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env        # then edit values
```

### Database

Local development works immediately with SQLite:

```env
DATABASE_URL=sqlite:///./interviewai.db
```

For PostgreSQL:

```bash
createdb interviewai
```

```env
DATABASE_URL=postgresql+psycopg2://postgres:password@localhost:5432/interviewai
```

Tables are created on startup while `AUTO_CREATE_TABLES=true`. In production set it
to `false` and manage schema changes with Alembic migrations.

---

## 4. Run

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API root: <http://127.0.0.1:8000/>
- Swagger UI: <http://127.0.0.1:8000/docs>
- ReDoc: <http://127.0.0.1:8000/redoc>
- Health: <http://127.0.0.1:8000/health>

For Swagger's **Authorize** button, use `POST /api/auth/token` (form fields
`username` = email, `password`) or call `POST /api/auth/login` and paste the token.

---

## 5. Configuration

All settings come from environment variables / `.env` (see `.env.example`).

| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | SQLAlchemy URL | `sqlite:///./interviewai.db` |
| `JWT_SECRET_KEY` | Token signing secret | dev placeholder |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime | 1440 |
| `CORS_ORIGINS` | Comma-separated frontend origins | `localhost:5173,127.0.0.1:5173` |
| `LLM_PROVIDER` | `mock` or `openai` | `mock` |
| `OPENAI_API_KEY` | Enables LLM + Whisper | unset |
| `OPENAI_BASE_URL` | OpenAI-compatible base URL | `https://api.openai.com/v1` |
| `LLM_MODEL` | Chat model | `gpt-4o-mini` |
| `WHISPER_MODEL` | Transcription model | `whisper-1` |
| `MAX_AUDIO_MB` | Upload limit | 25 |
| `ELEVENLABS_API_KEY` | Enables TTS + the voice agent | unset |
| `ELEVENLABS_AGENT_ID` | Conversational AI agent used for live voice interviews | unset |
| `ELEVENLABS_VOICE_ID` | Voice used for responses | `21m00Tcm4TlvDq8ikWAM` |

Never commit `.env`. Rotate keys if they leak.

---

## 6. Endpoints

All private endpoints require `Authorization: Bearer <access_token>`.
Errors return `{"detail": "..."}`; validation errors return
`{"detail": "Validation failed", "errors": [...]}`.

### Authentication
| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account, profile, return token |
| POST | `/api/auth/login` | JSON email/password login |
| POST | `/api/auth/token` | OAuth2 form login (Swagger) |
| GET | `/api/auth/me` | Current user |

### Profile
| Method | Path | Description |
|---|---|---|
| GET | `/api/profile` | Profile with nested user |
| PUT | `/api/profile` | Update name, phone, education, role, experience, skills |

### Interviews
| Method | Path | Description |
|---|---|---|
| POST | `/api/interviews` | Create interview (questions seeded) |
| GET | `/api/interviews` | List + `status`, `job_role`, `interview_type`, `search`, `sort`, `limit`, `offset` |
| GET | `/api/interviews/{id}` | Detail incl. questions and latest result |
| POST | `/api/interviews/{id}/start` | `pending → in_progress` |
| POST | `/api/interviews/{id}/end` | Grade answers, generate report |
| DELETE | `/api/interviews/{id}` | Delete interview + children (204) |

### AI interview engine
| Method | Path | Description |
|---|---|---|
| POST | `/api/ai/generate-question` | Generate and persist a new question |
| POST | `/api/ai/evaluate-answer` | Score one answer and store it |
| POST | `/api/ai/follow-up-question` | Context-aware follow-up, persisted |

### Voice
| Method | Path | Description |
|---|---|---|
| POST | `/api/voice/transcribe` | Multipart `file` → Whisper transcript |
| POST | `/api/voice/generate` | JSON `{text}` → `audio/mpeg` |
| GET | `/api/voice/agent/session` | Short-lived signed URL for the live voice agent |

### Results, analytics, realtime
| Method | Path | Description |
|---|---|---|
| GET | `/api/results/{interview_id}` | Full evaluation report |
| GET | `/api/analytics/dashboard` | Totals, averages, improvement, skill scores |
| GET | `/api/analytics/performance` | Trend, skills, categories, 14-day activity |
| WS | `/ws/interview/{interview_id}?token=JWT` | Live interview channel |

---

## 6a. Live voice agent (ElevenLabs Conversational AI)

The spoken interviewer ("Alex") is an ElevenLabs Conversational AI agent. Its id lives
in `ELEVENLABS_AGENT_ID`; the API key never leaves the server.

`GET /api/voice/agent/session` calls `POST /v1/convai/conversation/get-signed-url`
upstream and returns:

```jsonc
{ "agent_id": "agent_...", "signed_url": "wss://...", "provider": "elevenlabs",
  "connection_type": "websocket", "expires_in_seconds": 900 }
```

The browser joins with `startSession({ signedUrl })` from `@elevenlabs/react`.
Missing key or agent id → `503` with an explicit message.

---

## 7. Interview lifecycle

1. `POST /api/interviews` — validates config and seeds a role-aware question set.
2. `POST /api/interviews/{id}/start` — status becomes `in_progress`.
3. `POST /api/ai/evaluate-answer` per question — stores transcript + scores.
4. `POST /api/ai/follow-up-question` — optional deeper question from the last answer.
5. `POST /api/interviews/{id}/end` — aggregates every stored answer into
   `interview_results` and `interview_feedback`; status becomes `completed`.
6. `GET /api/results/{id}` — report for the frontend.

### Scoring

Every score is derived from submitted answer text:

- **Concepts** — coverage of the question's expected concepts.
- **Relevance** — concept coverage + overlap with question terms, penalised for
  very short answers.
- **Technical** — concept coverage, step markers, specificity, trade-off reasoning.
- **Communication** — sentence structure, length, filler-word ratio, connectives.
- **Problem solving** — process markers (`first`, `because`, `test`, `measure`…)
  and outcome language.

The overall score weights technical 30%, relevance 30%, communication 20%,
problem-solving 20%; the report is the mean of stored answer scores.

With `LLM_PROVIDER=openai` and a key configured, each answer is additionally sent
to the model for structured evaluation and the values are merged after clamping.
Failed LLM calls fall back to heuristics — an outage never breaks an interview.

---

## 8. WebSocket protocol

Connect: `ws://127.0.0.1:8000/ws/interview/<interview_id>?token=<JWT>`
(or an `Authorization: Bearer` header). The server verifies ownership.

Server → client events:

```jsonc
{ "type": "connected", "interview": { ... }, "next_question": { ... } }
{ "type": "evaluation", "question_id": "...", "scores": { "relevance": 72, "technical": 68,
  "communication": 80, "problem_solving": 65, "overall": 71 }, "feedback": "...",
  "next_question": { ... } }
{ "type": "interview_completed", "score": 71.0, "redirect": "/interview/results/<id>" }
{ "type": "error", "detail": "..." }
{ "type": "pong" }
```

Client → server events:

```jsonc
{ "type": "ping" }
{ "type": "answer", "question_id": "...", "answer_text": "..." }
{ "type": "next" }
{ "type": "end" }
```

---

## 9. Tests

```bash
cd backend
python -m pytest
```

Covers auth, profile, interview CRUD, ownership isolation, AI answer evaluation
and score ordering, follow-ups, report generation, analytics, voice configuration
guards, WebSocket auth and CORS-independent REST behaviour (30 tests).

With the server running:

```bash
python scripts/smoke_test.py http://127.0.0.1:8000
```

---

## 10. Security notes

- Passwords are hashed with bcrypt; hashes are never returned by the API.
- JWTs are signed with `JWT_SECRET_KEY`; replace the dev value before deploying.
- Every interview, question, result and analytics query is scoped to the
  authenticated user. Foreign IDs return `404` to avoid leaking existence.
- API keys are read from the environment only and never included in responses.
- Audio uploads are type- and size-checked.
- CORS is restricted to configured frontend origins.
- Demo/local limitations: auth tokens are bearer-only (no refresh tokens or
  revocation list), and tables are created automatically unless disabled.

## 11. Frontend integration notes

- Base URL: `http://127.0.0.1:8000/api`.
- Login returns `{ access_token, token_type, expires_in, user }`.
- `interview_type` accepts lowercase ids (`technical`, `hr`, `behavioral`, `mixed`);
  `difficulty` is normalised, so `Intermediate` also works.
- List endpoints return pagination metadata (`items`, `total`, `limit`, `offset`).
- Voice endpoints return `503` with an explicit message until provider keys are set.

## 12. Known limitations

- Whisper and ElevenLabs calls require external API keys and are not exercised by
  the automated tests; without keys the endpoints return `503` by design.
- PostgreSQL is fully supported by the ORM configuration but the test suite runs on
  SQLite for portability; run migrations/backups against your real database.
- No refresh-token or email-verification flow yet.
