// This component needs the browser: it watches when the section scrolls into
// view (IntersectionObserver), which only exists in the browser, and it keeps
// a "has it been seen yet?" state with useState.
"use client";

import { useEffect, useRef, useState } from "react";

// Small hook: returns a ref to attach and `true` once the element has been
// at least 15% on screen. It stops watching after the first time (runs once).
function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, inView];
}

// Wrap any section: it fades in and slides up 24px as it enters the screen.
// `delay` (ms) staggers items in a row. With reduced motion it simply shows.
export default function Reveal({ as: Tag = "div", delay = 0, className = "", children }) {
  const [ref, inView] = useInView();

  return (
    <Tag
      ref={ref}
      className={`reveal ${inView ? "is-visible" : ""} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
