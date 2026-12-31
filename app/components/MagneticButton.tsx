"use client";

import React, { useEffect, useRef } from "react";

export default function MagneticButton({
  id,
  children,
  className = "",
  onClick,
  ariaLabel,
}: {
  id?: string;
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel?: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);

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
    };

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);

    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <button
      id={id}
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`cursor-pointer ${className}`}
      style={{ transition: "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)" }}
    >
      {children}
    </button>
  );
}
