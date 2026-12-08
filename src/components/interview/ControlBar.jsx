import { Camera, CameraOff, Mic, MicOff, PhoneOff, Volume2, VolumeX } from 'lucide-react';
import { cn } from '../../utils/cn';

function ControlButton({ label, active, danger = false, onClick, children, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      title={label}
      className="group flex flex-col items-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        className={cn(
          'flex h-11 w-11 items-center justify-center rounded-full border transition',
          danger
            ? 'border-danger/30 bg-danger text-white hover:bg-red-600'
            : active
              ? 'border-line bg-card text-ink hover:bg-line/60'
              : 'border-transparent bg-stone-700 text-white hover:bg-stone-600',
        )}
      >
        {children}
      </span>
      <span className={cn('text-[11px] font-medium', danger ? 'text-danger' : 'text-muted')}>{label}</span>
    </button>
  );
}

export default function ControlBar({ micOn, cameraOn, speakerOn, onToggleMic, onToggleCamera, onToggleSpeaker, onEnd }) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-2xl border border-line bg-card px-4 py-3 shadow-card sm:gap-5">
      <ControlButton label={micOn ? 'Mute' : 'Unmute'} active={micOn} onClick={onToggleMic}>
        {micOn ? <Mic className="h-[18px] w-[18px]" /> : <MicOff className="h-[18px] w-[18px]" />}
      </ControlButton>
      <ControlButton label={cameraOn ? 'Stop video' : 'Start video'} active={cameraOn} onClick={onToggleCamera}>
        {cameraOn ? <Camera className="h-[18px] w-[18px]" /> : <CameraOff className="h-[18px] w-[18px]" />}
      </ControlButton>
      <ControlButton label={speakerOn ? 'Speaker on' : 'Speaker off'} active={speakerOn} onClick={onToggleSpeaker}>
        {speakerOn ? <Volume2 className="h-[18px] w-[18px]" /> : <VolumeX className="h-[18px] w-[18px]" />}
      </ControlButton>
      <span className="h-8 w-px bg-line" aria-hidden="true" />
      <ControlButton label="End Interview" danger onClick={onEnd}>
        <PhoneOff className="h-[18px] w-[18px]" />
      </ControlButton>
    </div>
  );
}
