import { useCallback, useEffect, useRef, useState } from 'react';

const PERMISSION_MESSAGES = {
  NotAllowedError: 'Permission was denied. Allow microphone access in your browser address bar and try again.',
  PermissionDeniedError:
    'Permission was denied. Allow microphone access in your browser address bar and try again.',
  NotFoundError: 'No microphone was found on this device.',
  DevicesNotFoundError: 'No microphone was found on this device.',
  NotReadableError: 'Your microphone is already in use by another application.',
  OverconstrainedError: 'The selected microphone does not support the requested settings.',
  SecurityError: 'Media access needs a secure connection (https or localhost).',
  TimeoutError:
    'Microphone access timed out. If you are using an embedded preview, open http://127.0.0.1:5173 in Chrome or Edge and allow microphone access.',
};

const MIC_TIMEOUT_MS = 12000;
const CAMERA_TIMEOUT_MS = 15000;

function withTimeout(promise, ms) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error('Media permission request timed out');
      err.name = 'TimeoutError';
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timerId));
}

function cameraProblem(err) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'Camera access is blocked for this window, so video is off. Your microphone still works — to use video, open http://127.0.0.1:5173 in Chrome or Edge and allow the camera there, then choose Retry camera.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No camera was found on this device, so video is off. Your microphone still works.';
    case 'NotReadableError':
      return 'Your camera is already in use by another app, so video is off. Close that app, then choose Retry camera.';
    case 'OverconstrainedError':
      return 'This camera does not support the requested video settings, so video is off. Choose Retry camera.';
    case 'SecurityError':
      return 'This page is not a secure context, so the camera is unavailable. Open http://127.0.0.1:5173 in Chrome or Edge.';
    case 'TimeoutError':
      return 'The camera did not respond (it is probably blocked for this window), so video is off. Your microphone still works — open http://127.0.0.1:5173 in Chrome or Edge for video.';
    default:
      return 'The camera could not be started, so video is off. Your microphone still works.';
  }
}

export function useMediaStream() {
  const videoElRef = useRef(null);
  const streamRef = useRef(null);
  const mountedRef = useRef(true);
  const inFlightRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [error, setError] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [permissionState, setPermissionState] = useState('unknown');

  const attachStream = useCallback((el, mediaStream) => {
    if (!el) return;
    if (el.srcObject !== (mediaStream || null)) {
      el.srcObject = mediaStream || null;
    }
    if (mediaStream) {
      el.play?.().catch(() => {});
    }
  }, []);

  // Callback ref ensures srcObject attaches even when <video> mounts after stream resolves
  const videoRef = useCallback(
    (node) => {
      videoElRef.current = node;
      attachStream(node, streamRef.current);
    },
    [attachStream],
  );

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    attachStream(videoElRef.current, null);
    setStream(null);
    setCameraOn(false);
    setMicOn(false);
    setCameraError(null);
  }, [attachStream]);

  const syncTrackFlags = useCallback((media) => {
    const videoTracks = media?.getVideoTracks() || [];
    const audioTracks = media?.getAudioTracks() || [];
    setCameraOn(videoTracks.some((t) => t.readyState === 'live' && t.enabled));
    setMicOn(audioTracks.some((t) => t.readyState === 'live' && t.enabled));
  }, []);

  // Camera is negotiated on its own: a blocked or hanging camera request must never
  // hold up the microphone, which is what the interview actually needs.
  const addVideoTrack = useCallback(
    async (media) => {
      const target = media || streamRef.current;
      if (!target) return null;

      const liveVideo = target.getVideoTracks().find((track) => track.readyState === 'live');
      if (liveVideo) {
        liveVideo.enabled = true;
        syncTrackFlags(target);
        setCameraError(null);
        return target;
      }

      try {
        const videoStream = await withTimeout(
          navigator.mediaDevices.getUserMedia({ video: true }),
          CAMERA_TIMEOUT_MS,
        );
        const newTrack = videoStream.getVideoTracks()[0];
        if (!newTrack) {
          const notFound = new Error('No video track returned');
          notFound.name = 'NotFoundError';
          throw notFound;
        }
        target.addTrack(newTrack);
        attachStream(videoElRef.current, target);
        syncTrackFlags(target);
        setCameraError(null);
        setError(null);
      } catch (err) {
        if (mountedRef.current) setCameraError(cameraProblem(err));
      }
      return target;
    },
    [attachStream, syncTrackFlags],
  );

  const request = useCallback(async () => {
    if (streamRef.current && streamRef.current.getTracks().some((t) => t.readyState === 'live')) {
      syncTrackFlags(streamRef.current);
      return streamRef.current;
    }
    if (inFlightRef.current) return inFlightRef.current;

    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser does not expose microphone access. Open in Chrome or Edge to enable audio and video.');
      setCameraError('Camera access is unavailable in this browser window.');
      setPermissionState('unsupported');
      return null;
    }

    setRequesting(true);
    const pending = (async () => {
      let media = null;
      try {
        media = await withTimeout(navigator.mediaDevices.getUserMedia({ audio: true }), MIC_TIMEOUT_MS);
      } catch (audioErr) {
        if (audioErr?.name === 'SecurityError') throw audioErr;
        // Microphone refused: one last try for a combined grant before giving up.
        media = await withTimeout(
          navigator.mediaDevices.getUserMedia({ video: true, audio: true }),
          MIC_TIMEOUT_MS,
        );
      }
      if (!mountedRef.current) {
        media.getTracks().forEach((track) => track.stop());
        return null;
      }
      streamRef.current = media;
      setStream(media);
      syncTrackFlags(media);
      setPermissionState('granted');
      setError(null);
      return media;
    })().finally(() => {
      inFlightRef.current = null;
      if (mountedRef.current) setRequesting(false);
    });

    inFlightRef.current = pending;

    try {
      const media = await pending;
      if (media && mountedRef.current && !media.getVideoTracks().length) {
        // Fire-and-forget: the call UI is usable while the camera is negotiated.
        addVideoTrack(media);
      }
      return media;
    } catch (mediaError) {
      if (!mountedRef.current) return null;
      const message =
        PERMISSION_MESSAGES[mediaError?.name] ||
        'Camera and microphone could not be started. You can continue the interview without them.';
      setError(message);
      setPermissionState(
        mediaError?.name === 'NotAllowedError' || mediaError?.name === 'PermissionDeniedError'
          ? 'denied'
          : 'prompt',
      );
      setCameraOn(false);
      setMicOn(false);
      setCameraError(cameraProblem(mediaError));
      return null;
    }
  }, [addVideoTrack, syncTrackFlags]);

  const enableCamera = useCallback(async () => {
    if (!streamRef.current) return request();
    return addVideoTrack(streamRef.current);
  }, [addVideoTrack, request]);

  const toggleCamera = useCallback(async () => {
    if (!streamRef.current || !streamRef.current.getTracks().some((t) => t.readyState === 'live')) {
      await request();
      return;
    }
    const track = streamRef.current.getVideoTracks().find((t) => t.readyState === 'live');
    if (!track) {
      await enableCamera();
      return;
    }
    const next = !track.enabled;
    track.enabled = next;
    setCameraOn(next);
  }, [request, enableCamera]);

  const toggleMic = useCallback(async () => {
    if (!streamRef.current || !streamRef.current.getTracks().some((t) => t.readyState === 'live')) {
      await request();
      return;
    }
    const track = streamRef.current.getAudioTracks()[0];
    if (!track || track.readyState !== 'live') {
      try {
        const audioStream = await withTimeout(
          navigator.mediaDevices.getUserMedia({ audio: true }),
          MIC_TIMEOUT_MS,
        );
        const newTrack = audioStream.getAudioTracks()[0];
        if (newTrack && streamRef.current) {
          streamRef.current.addTrack(newTrack);
          syncTrackFlags(streamRef.current);
        }
      } catch (err) {
        setError(PERMISSION_MESSAGES[err?.name] || 'Could not start microphone.');
      }
      return;
    }
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  }, [request, syncTrackFlags]);

  useEffect(() => {
    attachStream(videoElRef.current, stream);
  }, [stream, attachStream]);

  useEffect(() => {
    if (!navigator.permissions?.query) return undefined;
    let active = true;
    navigator.permissions
      .query({ name: 'camera' })
      .then((status) => {
        if (active) setPermissionState(status.state);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopTracks();
    };
  }, [stopTracks]);

  return {
    videoRef,
    stream,
    cameraOn,
    micOn,
    error,
    cameraError,
    requesting,
    permissionState,
    request,
    enableCamera,
    toggleCamera,
    toggleMic,
    stopTracks,
  };
}
