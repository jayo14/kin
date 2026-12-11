// This component needs the browser: it uses IntersectionObserver to notice
// when each .reveal section scrolls into view. It draws nothing itself.
"use client";

import { useEffect } from "react";

// Adds "is-visible" to each .reveal element once it is 15% on screen,
// then stops watching that element (each section reveals only once).
export default function RevealObserver() {
  useEffect(() => {
    const elements = document.querySelectorAll(".reveal:not(.is-visible)");
    if (!("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return null;
}
