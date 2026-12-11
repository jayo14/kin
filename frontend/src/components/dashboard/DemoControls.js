import PlayIcon from "@/components/icons/PlayIcon";
import ClockIcon from "@/components/icons/ClockIcon";

// Two small pills for the live demo, clearly marked as demo tools.
export default function DemoControls({ onStartTimer, onSimulateMissed, disabled }) {
  const pill =
    "inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold shadow-soft ring-1 ring-ink/10 hover:ring-ink/30 disabled:opacity-50";

  return (
    <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Demo controls">
      <button type="button" onClick={onStartTimer} disabled={disabled} className={pill}>
        <PlayIcon size={16} /> Demo: 20-second timer
      </button>
      <button type="button" onClick={onSimulateMissed} disabled={disabled} className={pill}>
        <ClockIcon size={16} /> Simulate missed check-in
      </button>
    </div>
  );
}
