"use client";

import { useEffect, useRef } from "react";

export default function Bean() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const target = canvas.current!;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      import("@/lib/roast").then(({ roast }) => {
        if (!cancelled) dispose = roast(target);
      }).catch(() => { target.hidden = true; });
    }, { rootMargin: "260px" });
    observer.observe(target);
    return () => { cancelled = true; observer.disconnect(); dispose?.(); };
  }, []);
  return <div className="bean-stage">
    <div className="bean-orbit" aria-hidden="true">
      {Array.from({length: 13}, (_, i) => <i key={i} style={{ transform: `rotate(${i * 8}deg) scale(${1 - .018 * i},${.77 - .016 * i})` }} />)}
    </div>
    <canvas ref={canvas} aria-label="Hạt cà phê 3D" />
    <svg className="drag-hint" aria-hidden width="62" height="22" viewBox="0 0 62 22" fill="none" stroke="currentColor">
      <path d="M3 11h17M8 6l-5 5 5 5m51-5H42m12-5 5 5-5 5"/>
      <circle cx="31" cy="11" r="8"/><circle cx="31" cy="11" r="2" fill="currentColor"/>
    </svg>
  </div>;
}
