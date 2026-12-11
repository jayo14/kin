import { formatTimeLeft } from "@/lib/format";

// "Next check-in in 27 days", or a ticking 00:14 for the one-minute demo.
// The ticking number is hidden from screen readers (it would be read out
// every second); StatusCard has a calmer live message for them instead.
export default function Countdown({ secondsLeft, label = "Next check-in in" }) {
  return (
    <p className="text-lg text-white/85">
      {label}{" "}
      <span aria-hidden="true" className="font-semibold text-white tabular-nums">
        {formatTimeLeft(secondsLeft)}
      </span>
    </p>
  );
}
