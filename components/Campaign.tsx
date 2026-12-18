"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const scenes = [
  { src: "iced", alt: "Dòng cà phê rót vào ly đá, hòa cùng những vân sữa" },
  { src: "roast", alt: "Hạt cà phê rang giữa những tia nắng" },
  { src: "crema", alt: "Một giọt cà phê chạm vào lớp crema" },
];

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function subscribe(update: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

function Arrow({ back = false }: { back?: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true" style={{ transform: back ? "rotate(180deg)" : undefined }}>
    <path d="M3 12h17m-7-7 7 7-7 7" />
  </svg>;
}

export default function Campaign() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const prefersStill = useSyncExternalStore(subscribe, reduced, () => false);
  const hero = useRef<HTMLElement>(null);
  const stage = useRef<HTMLCanvasElement>(null);
  const swipe = useRef<{x: number; y: number} | null>(null);
  const move = (step: number) => setIndex(i => (i + step + scenes.length) % scenes.length);

  useEffect(() => {
    if (prefersStill) return;
    const section = hero.current!;
    const canvas = stage.current!;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    import("@/lib/coffeeScene").then(({ startScene }) => {
      if (!cancelled) dispose = startScene(section, canvas);
    }).catch(() => { canvas.hidden = true; });
    return () => { cancelled = true; dispose?.(); };
  }, [prefersStill]);

  useEffect(() => {
    const main = hero.current!.parentElement!;
    main.toggleAttribute("data-still", paused || prefersStill);
    main.dispatchEvent(new Event("motionchange"));
  }, [paused, prefersStill]);

  return (
    <section ref={hero} className="campaign" data-slide={index} aria-label="After Bloom"
      onTouchStart={e => { const p = e.touches[0]; swipe.current = e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null; }}
      onTouchEnd={e => {
        const p = e.changedTouches[0], start = swipe.current;
        if (!start) return;
        const dx = p.clientX - start.x;
        if (Math.abs(dx) > 54 && Math.abs(dx) > 1.6 * Math.abs(p.clientY - start.y)) move(dx < 0 ? 1 : -1);
        swipe.current = null;
      }}>
      <div className="campaign-frame">
        <div className="campaign-film">
          {scenes.map(({ src, alt }, i) => (
            <Image key={src} src={`/motion/${src}.png`} alt={alt} fill quality={90}
              sizes="(max-width: 720px) 1100px, (max-width: 1500px) 1672px, 100vw"
              loading="eager" fetchPriority={i === 0 ? "high" : "low"}
              data-active={index === i} aria-hidden={index !== i} />
          ))}
          <canvas ref={stage} aria-hidden="true" />
        </div>
      </div>
      <div className="campaign-copy">
        <p className="eyebrow"><i aria-hidden />AFTER BLOOM · COFFEE FOR FOCUS</p>
        <h1><span>Find your</span>{" "}<span>everyday</span>{" "}<span>coffee<b>.</b></span></h1>
        <p>Một khoảng dừng.<br />Cho điều bạn muốn dành tâm trí.</p>
        <Link href="/shop" className="discover">Khám phá cà phê <Arrow /></Link>
      </div>
      <div className="campaign-controls">
        <div className="scene-picker" role="group" aria-label="Chọn cảnh cà phê">
          <button type="button" onClick={() => move(-1)} aria-label="Cảnh trước"><Arrow back /></button>
          <button type="button" onClick={() => move(1)} aria-label="Cảnh tiếp theo"><Arrow /></button>
          <div className="scene-number" aria-live="polite" aria-atomic="true">
            <span>0{index + 1}</span><i aria-hidden="true"><b style={{ transform: `translateX(${index * 100}%)` }} /></i><span>03</span>
            <span className="sr-only">{scenes[index].alt}</span>
          </div>
        </div>
        <Link className="slow-link" href="#moments">CHẬM LẠI MỘT NHỊP <span aria-hidden>↓</span></Link>
        <div className="campaign-signature">
          <span>MODERN VIETNAMESE<br />SPECIALTY COFFEE</span>
          {!prefersStill && <button type="button" aria-label={paused ? "Bật chuyển động" : "Tạm dừng chuyển động"}
            title={paused ? "Bật chuyển động" : "Tạm dừng chuyển động"} onClick={() => setPaused(!paused)}>
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden fill="currentColor">
              <path d={paused ? "M6 3L17 10 6 17Z" : "M5 4h3v12H5zM12 4h3v12h-3z"} />
            </svg>
          </button>}
        </div>
      </div>
    </section>
  );
}
