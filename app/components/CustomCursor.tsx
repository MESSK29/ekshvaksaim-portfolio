"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePortfolioStore } from "@/app/stores/usePortfolioStore";

export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const label = usePortfolioStore((s) => s.cursorLabel);
  const active = usePortfolioStore((s) => s.cursorActive);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine) return;
    setEnabled(true);
    document.body.classList.add("has-custom-cursor");

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let ringX = targetX;
    let ringY = targetY;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      const el = e.target as HTMLElement | null;
      const isField =
        el?.tagName === "INPUT" ||
        el?.tagName === "TEXTAREA" ||
        el?.tagName === "SELECT" ||
        el?.isContentEditable;
      setHidden(Boolean(isField));
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      }
    };

    const onLeave = () => setHidden(true);
    const onEnter = () => setHidden(false);

    const tick = () => {
      ringX += (targetX - ringX) * 0.16;
      ringY += (targetY - ringY) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("mouseenter", onEnter);
    raf = requestAnimationFrame(tick);

    return () => {
      document.body.classList.remove("has-custom-cursor");
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("mouseenter", onEnter);
      cancelAnimationFrame(raf);
    };
  }, []);

  if (!enabled) return null;

  const ringSize = label ? 58 : active ? 42 : 28;

  return (
    <div
      className="no-print pointer-events-none fixed inset-0 z-[120]"
      style={{ opacity: hidden ? 0 : 1, transition: "opacity 0.18s ease" }}
      aria-hidden="true"
    >
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-1.5 w-1.5 rounded-full bg-[#c8321f]"
      />
      <div
        ref={ringRef}
        className="fixed left-0 top-0 flex items-center justify-center rounded-full border border-[#c8321f]/80 bg-[#c8321f]/5 transition-[width,height,background-color] duration-200 ease-out"
        style={{
          width: ringSize,
          height: ringSize,
          backgroundColor: label ? "rgba(200,50,31,0.16)" : "transparent",
        }}
      >
        {label && (
          <span className="font-sans text-[9px] font-medium tracking-[0.18em] text-[#ece6d8]">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
