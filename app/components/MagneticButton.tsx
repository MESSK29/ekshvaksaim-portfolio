"use client";

import React, { useEffect, useRef } from "react";
import { usePortfolioStore } from "@/app/stores/usePortfolioStore";
import { soundEngine } from "@/app/lib/audio";

export default function MagneticButton({
  id,
  children,
  className = "",
  onClick,
  ariaLabel,
  cursorLabel,
}: {
  id?: string;
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel?: string;
  cursorLabel?: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const setCursor = usePortfolioStore((s) => s.setCursor);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const maxPull = 8;
      const pullX = Math.max(-maxPull, Math.min(maxPull, dx * 0.28));
      const pullY = Math.max(-maxPull, Math.min(maxPull, dy * 0.28));
      el.style.transform = `translate3d(${pullX}px, ${pullY}px, 0)`;
    };

    const onLeave = () => {
      el.style.transform = "translate3d(0, 0, 0)";
      setCursor(null, false);
    };

    const onEnter = () => {
      setCursor(cursorLabel ?? null, true);
      soundEngine.playDialClick();
    };

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    el.addEventListener("mouseenter", onEnter);

    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
      el.removeEventListener("mouseenter", onEnter);
    };
  }, [cursorLabel, setCursor]);

  return (
    <button
      id={id}
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={className}
      style={{ transition: "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)" }}
    >
      {children}
    </button>
  );
}
