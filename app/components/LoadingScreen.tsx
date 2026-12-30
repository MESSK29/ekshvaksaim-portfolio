"use client";

import React, { useEffect, useState } from "react";
import { enableSound, playSoundReceiver, playSoundRing } from "@/app/lib/sound";
import { usePortfolioStore } from "@/app/stores/usePortfolioStore";

export default function LoadingScreen() {
  const loadProgress = usePortfolioStore((s) => s.loadProgress);
  const setLoadProgress = usePortfolioStore((s) => s.setLoadProgress);
  const setLoaded = usePortfolioStore((s) => s.setLoaded);
  const setIntroDone = usePortfolioStore((s) => s.setIntroDone);
  const reducedMotion = usePortfolioStore((s) => s.reducedMotion);

  const [phase, setPhase] = useState<"loading" | "choice" | "diving" | "done">("loading");
  const [returningSound, setReturningSound] = useState(false);

  // Check returning visitor preference
  useEffect(() => {
    try {
      const saved = localStorage.getItem("em-sound");
      if (saved === "on") setReturningSound(true);
    } catch {
      // ignore storage
    }
  }, []);

  useEffect(() => {
    if (phase !== "loading") return;

    const start = performance.now();
    const duration = reducedMotion ? 350 : 1050;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setLoadProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        setLoaded(true);
        setPhase("choice");
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, reducedMotion, setLoadProgress, setLoaded]);

  // If returning visitor already allowed sound, arm it on their very first click/keydown
  useEffect(() => {
    if (!returningSound || phase !== "choice") return;
    const arm = async () => {
      await enableSound();
      usePortfolioStore.setState({ soundEnabled: true });
      playSoundRing();
    };
    window.addEventListener("pointerdown", arm, { once: true });
    window.addEventListener("keydown", arm, { once: true });
    return () => {
      window.removeEventListener("pointerdown", arm);
      window.removeEventListener("keydown", arm);
    };
  }, [returningSound, phase]);

  const enterSite = async (withSound: boolean) => {
    try {
      localStorage.setItem("em-sound", withSound ? "on" : "off");
    } catch {
      // ignore
    }

    if (withSound) {
      await enableSound();
      usePortfolioStore.setState({ soundEnabled: true });
      playSoundReceiver();
    } else {
      usePortfolioStore.setState({ soundEnabled: false });
    }

    setPhase("diving");
    window.setTimeout(
      () => {
        setPhase("done");
        setIntroDone(true);
      },
      reducedMotion ? 160 : 820
    );
  };

  if (phase === "done") return null;

  const dialRotation = (loadProgress / 100) * 300;
  const strokeDashoffset = 100 - loadProgress;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0a0a0b] px-6 text-center"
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

      <div
        className="relative flex flex-col items-center"
        style={{
          transform:
            phase === "diving" ? "scale(11) translateY(-2%)" : "scale(1)",
          transition:
            phase === "diving"
              ? "transform 0.82s cubic-bezier(0.76, 0, 0.24, 1)"
              : "transform 0.35s ease",
        }}
      >
        <div className={phase === "choice" ? "animate-ring" : ""}>
          <svg
            width="136"
            height="120"
            viewBox="0 0 136 120"
            aria-hidden="true"
            className="overflow-visible"
          >
            <g
              style={{
                transform:
                  phase === "diving"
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

            <rect x="44" y="38" width="6" height="11" rx="2" fill="#c99a4a" />
            <rect x="86" y="38" width="6" height="11" rx="2" fill="#c99a4a" />

            <path
              d="M36 47 L100 47 L116 96 C118 102, 114 107, 107 107 L29 107 C22 107, 18 102, 20 96 Z"
              fill="#c8321f"
            />
            <path d="M42 52 L94 52 L106 96 L30 96 Z" fill="#d8422e" opacity="0.28" />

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
            <circle cx="68" cy="77" r="9.5" fill="#111111" />
            <circle cx="68" cy="77" r="9.5" fill="none" stroke="#c99a4a" strokeWidth="1" />
          </svg>
        </div>

        {phase === "loading" && (
          <div className="mt-6 flex items-center gap-3 font-sans text-[11px] uppercase tracking-[0.26em] text-[#c0bcb2]">
            <span>Connecting</span>
            <span className="tabular-nums text-[#ece6d8]">
              {Math.round(loadProgress).toString().padStart(2, "0")}%
            </span>
          </div>
        )}

        {phase === "choice" && (
          <div className="mt-7 flex flex-col items-center gap-3">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void enterSite(true)}
                className="min-h-[44px] cursor-pointer border border-[#c8321f] bg-[#c8321f] px-6 py-2.5 font-sans text-xs font-medium uppercase tracking-[0.18em] text-[#ece6d8] transition-colors hover:bg-[#b02817]"
              >
                Pick up with sound
              </button>
              <button
                type="button"
                onClick={() => void enterSite(false)}
                className="min-h-[44px] cursor-pointer border border-[#ece6d8]/30 bg-black/40 px-5 py-2.5 font-sans text-xs uppercase tracking-[0.18em] text-[#ece6d8] transition-colors hover:border-[#ece6d8]"
              >
                Enter quietly
              </button>
            </div>
            <p className="font-sans text-[11px] tracking-wide text-[#c0bcb2]">
              Best with headphones
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
