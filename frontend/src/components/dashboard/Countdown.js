import { formatTimeLeft } from "@/lib/format";

// "Next check-in in 27 days", or a ticking 00:14 in demo mode.
// The ticking number is hidden from screen readers (it would be read out
// every second); StatusCard has a calmer live message for them instead.
export default function Countdown({ secondsLeft }) {
  return (
    <p className="text-lg text-white/85">
      Next check-in in{" "}
      <span aria-hidden="true" className="font-semibold text-white tabular-nums">
        {formatTimeLeft(secondsLeft)}
      </span>
    </p>
  );
}
