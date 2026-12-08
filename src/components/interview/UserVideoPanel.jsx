import { useState } from 'react';
import { Camera, CameraOff, Check, Copy, Mic, MicOff, RefreshCw, VideoOff } from 'lucide-react';
import Avatar from '../common/Avatar';
import { cn } from '../../utils/cn';

export default function UserVideoPanel({
  videoRef,
  cameraOn,
  micOn,
  requesting,
  error,
  cameraError,
  userName = 'You',
  avatar,
  onEnable,
}) {
  const [copied, setCopied] = useState(false);

  const copyPageUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-stone-900">
      <div className="relative aspect-video w-full">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={cn(
            'h-full w-full -scale-x-100 object-cover transition-opacity duration-300',
            cameraOn ? 'opacity-100' : 'opacity-0',
          )}
        />
        {!cameraOn && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-stone-900 via-stone-900 to-stone-800 px-5 pb-12 pt-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/5">
              <VideoOff className="h-5 w-5 text-white/70" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">Camera is off</p>
              <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-white/65">
                {cameraError || error || 'Enable your camera and microphone to see yourself during the interview.'}
              </p>
            </div>
            {onEnable && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onEnable}
                  disabled={requesting}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
                >
                  {requesting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                  {requesting
                    ? 'Requesting access…'
                    : cameraError
                      ? 'Retry camera'
                      : error
                        ? 'Try again'
                        : 'Enable camera & microphone'}
                </button>
                {(error || cameraError) && (
                  <button
                    type="button"
                    onClick={copyPageUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/30 px-3 py-1.5 text-xs font-medium text-white/85 transition hover:bg-white/15"
                    title="Copy URL to open in Chrome or Edge"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'URL copied' : 'Copy URL for browser'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg bg-black/50 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
            <Avatar name={userName} src={avatar} size="sm" className="h-5 w-5 text-[9px]" />
            {userName}
          </div>
          <span
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-lg backdrop-blur-sm',
              micOn ? 'bg-black/50 text-white' : 'bg-danger text-white',
            )}
            title={micOn ? 'Microphone on' : 'Microphone off'}
          >
            {micOn ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
          </span>
          <span
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-lg backdrop-blur-sm',
              cameraOn ? 'bg-black/50 text-white' : 'bg-danger text-white',
            )}
            title={cameraOn ? 'Camera on' : 'Camera off'}
          >
            {cameraOn ? <Camera className="h-3.5 w-3.5" /> : <CameraOff className="h-3.5 w-3.5" />}
          </span>
        </div>
      </div>
    </div>
  );
}
