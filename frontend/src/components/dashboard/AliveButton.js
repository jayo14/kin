// The I'm Alive button runs in the browser: it reacts to a tap, keeps track
// of the ripple animation and the "checking in…" state with useState.
"use client";

import { useState } from "react";
import { formatTimeLeft } from "@/lib/format";

// The hero interaction: huge, mint, satisfying to press. On tap it scales
// down a little (CSS :active), a soft ripple spreads, and it calls onPress.
export default function AliveButton({ onPress, busy, waitSeconds = 0 }) {
  const waiting = waitSeconds > 0;
  const [ripples, setRipples] = useState(0);

  function handleClick() {
    if (busy || waiting) return;
    setRipples((n) => n + 1); // a new key restarts the ripple animation
    onPress();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-busy={busy || undefined}
      disabled={waiting}
      className="btn alive-button relative flex min-h-20 w-full flex-col items-center justify-center overflow-hidden rounded-full bg-mint px-8 py-4 text-ink shadow-soft hover:bg-[#62c8c0] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {ripples > 0 && <span key={ripples} className="alive-ripple" aria-hidden="true" />}
      <span className="relative text-2xl font-extrabold tracking-tight">
        {busy ? "Waiting for Phantom…" : "I'm Alive"}
      </span>
      <span className="relative text-sm font-semibold text-ink/75">
        {waiting ? `Available again in ${formatTimeLeft(waitSeconds)}` : "Tap to check in"}
      </span>
    </button>
  );
}
