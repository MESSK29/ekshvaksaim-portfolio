"use client";

import React, { useEffect, useState } from "react";
import { soundEngine } from "@/app/lib/audio";
import { usePortfolioStore } from "@/app/stores/usePortfolioStore";

export default function LoadingScreen() {
  const loadProgress = usePortfolioStore((s) => s.loadProgress);
  const setLoadProgress = usePortfolioStore((s) => s.setLoadProgress);
  const setLoaded = usePortfolioStore((s) => s.setLoaded);
  const setIntroDone = usePortfolioStore((s) => s.setIntroDone);
  const reducedMotion = usePortfolioStore((s) => s.reducedMotion);

  const [phase, setPhase] = useState<"loading" | "ringing" | "diving" | "done">("loading");

  useEffect(() => {
    if (phase !== "loading") return;

    const start = performance.now();
    const duration = reducedMotion ? 400 : 1150;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setLoadProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        setLoaded(true);
        setPhase("ringing");
        soundEngine.playRing();
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, reducedMotion, setLoadProgress, setLoaded]);

  useEffect(() => {
    if (phase === "ringing") {
      const t = setTimeout(() => setPhase("diving"), reducedMotion ? 120 : 520);
      return () => clearTimeout(t);
    }
    if (phase === "diving") {
      const t = setTimeout(() => {
        setPhase("done");
        setIntroDone(true);
      }, reducedMotion ? 180 : 880);
      return () => clearTimeout(t);
    }
  }, [phase, reducedMotion, setIntroDone]);

  if (phase === "done") return null;

  const dialRotation = (loadProgress / 100) * 300;
  const strokeDashoffset = 100 - loadProgress;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0a0a0b]"
      style={{
        opacity: phase === "diving" ? 0 : 1,
        transition: "opacity 0.8s cubic-bezier(0.22, 1, 0.36, 1)",
        pointerEvents: phase === "diving" ? "none" : "auto",
      }}
      aria-live="polite"
      aria-label={`Loading portfolio ${Math.round(loadProgress)} percent`}
    >
      {/* Frame line drawing itself around the viewport */}
      <div className="pointer-events-none fixed inset-3">
        <svg className="h-full w-full" preserveAspectRatio="none">
          <rect
            x="0.5"
            y="0.5"
            width="99%"
            height="99%"
            fill="none"
            stroke="#ece6d8"
            strokeOpacity="0.4"
            strokeWidth="1"
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
      </div>

      {/* Central rotary telephone zooming through the dial hole */}
      <div
        className="relative flex flex-col items-center"
        style={{
          transform:
            phase === "diving"
              ? "scale(11) translateY(-2%)"
              : phase === "ringing"
              ? "scale(1.06)"
              : "scale(1)",
          transition:
            phase === "diving"
              ? "transform 0.88s cubic-bezier(0.76, 0, 0.24, 1)"
              : "transform 0.35s ease",
        }}
      >
        <div className={phase === "ringing" ? "animate-ring" : ""}>
          <svg
            width="136"
            height="120"
            viewBox="0 0 136 120"
            aria-hidden="true"
            className="overflow-visible"
          >
            {/* Handset / receiver lifts off at ringing/diving */}
            <g
              style={{
                transform:
                  phase === "ringing" || phase === "diving"
                    ? "translateY(-16px) rotate(-6deg)"
                    : "translateY(0px)",
                transformOrigin: "68px 34px",
                transition: "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <path
                d="M16 34 C24 14, 112 14, 120 34 C123 41, 116 48, 108 46 L100 37 C93 30, 43 30, 36 37 L28 46 C20 48, 13 41, 16 34 Z"
                fill="#c8321f"
              />
              <rect x="20" y="34" width="20" height="8" rx="4" fill="#9c2415" opacity="0.5" />
              <rect x="96" y="34" width="20" height="8" rx="4" fill="#9c2415" opacity="0.5" />
            </g>

            {/* Brass cradle hooks */}
            <rect x="44" y="38" width="6" height="11" rx="2" fill="#c99a4a" />
            <rect x="86" y="38" width="6" height="11" rx="2" fill="#c99a4a" />

            {/* Red phone body */}
            <path
              d="M36 47 L100 47 L116 96 C118 102, 114 107, 107 107 L29 107 C22 107, 18 102, 20 96 Z"
              fill="#c8321f"
            />
            <path
              d="M42 52 L94 52 L106 96 L30 96 Z"
              fill="#d8422e"
              opacity="0.28"
            />

            {/* Rotary dial */}
            <g
              style={{
                transform: `rotate(${dialRotation}deg)`,
                transformOrigin: "68px 77px",
              }}
            >
              <circle cx="68" cy="77" r="24" fill="#ece6d8" />
              <circle cx="68" cy="77" r="23" fill="none" stroke="#c99a4a" strokeWidth="1.5" />
              {[0, 36, 72, 108, 144, 180, 216, 252, 288].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const hx = 68 + Math.cos(rad) * 16.5;
                const hy = 77 + Math.sin(rad) * 16.5;
                return <circle key={deg} cx={hx} cy={hy} r="3.4" fill="#181412" />;
              })}
            </g>
            {/* Center dial hole */}
            <circle cx="68" cy="77" r="9.5" fill="#111111" />
            <circle cx="68" cy="77" r="9.5" fill="none" stroke="#c99a4a" strokeWidth="1" />
          </svg>
        </div>

        <div
          className="mt-6 flex items-center gap-3 font-sans text-[11px] uppercase tracking-[0.26em] text-[#c0bcb2]"
          style={{
            opacity: phase === "diving" ? 0 : 1,
            transition: "opacity 0.25s ease",
          }}
        >
          <span>{phase === "ringing" ? "Ringing..." : "Connecting"}</span>
          <span className="tabular-nums text-[#ece6d8]">
            {Math.round(loadProgress).toString().padStart(2, "0")}%
          </span>
        </div>
      </div>
    </div>
  );
}
