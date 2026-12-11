// This button needs the browser: it remembers whether the strip is paused
// (useState) and reacts to a click. Moving text that can't be stopped is hard
// for some people to read, so we give them a real pause control.
"use client";

import { useState } from "react";

export default function MarqueePause({ targetId }) {
  const [paused, setPaused] = useState(false);

  function toggle() {
    const next = !paused;
    setPaused(next);
    document.getElementById(targetId)?.toggleAttribute("data-paused", next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={paused}
      aria-controls={targetId}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-ink shadow-soft"
    >
      <span className="sr-only">{paused ? "Play the moving strip" : "Pause the moving strip"}</span>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
        {paused ? <path d="M8 5.5v13l10-6.5Z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
      </svg>
    </button>
  );
}
