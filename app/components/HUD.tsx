"use client";

import React, { useCallback, useEffect } from "react";
import { usePortfolioStore } from "@/app/stores/usePortfolioStore";
import {
  disableSound,
  enableSound,
  playSoundTick,
} from "@/app/lib/sound";
import MagneticButton from "./MagneticButton";

export default function HUD() {
  const theme = usePortfolioStore((s) => s.theme);
  const themeRipple = usePortfolioStore((s) => s.themeRipple);
  const setTheme = usePortfolioStore((s) => s.setTheme);
  const soundEnabled = usePortfolioStore((s) => s.soundEnabled);
  const toggleSound = usePortfolioStore((s) => s.toggleSound);
  const setQuickViewOpen = usePortfolioStore((s) => s.setQuickViewOpen);
  const openContact = usePortfolioStore((s) => s.openContact);
  const activePainting = usePortfolioStore((s) => s.activePainting);
  const quickViewOpen = usePortfolioStore((s) => s.quickViewOpen);

  // Restore saved theme on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("em-theme");
      if (saved === "ocean" || saved === "night") {
        document.documentElement.setAttribute("data-theme", saved);
        usePortfolioStore.setState({ theme: saved });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleSound = useCallback(async () => {
    const next = !usePortfolioStore.getState().soundEnabled;
    toggleSound();
    try {
      localStorage.setItem("em-sound", next ? "on" : "off");
    } catch {
      // ignore
    }
    if (next) {
      await enableSound();
      playSoundTick();
    } else {
      disableSound();
    }
  }, [toggleSound]);

  // 'M' keyboard shortcut (ignored while typing in form inputs) + tab visibility suspend
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "m" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      void handleToggleSound();
    };

    const onVisibility = () => {
      const enabled = usePortfolioStore.getState().soundEnabled;
      if (!enabled) return;
      if (document.hidden) {
        disableSound();
      } else {
        void enableSound();
      }
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [handleToggleSound]);

  const handleToggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = theme === "night" ? "ocean" : "night";
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("em-theme", next);
    } catch {
      // ignore
    }
    setTheme(next, { x, y });
  };

  return (
    <>
      {/* Thin white frame line 12px inside viewport edge */}
      <div className="viewport-frame no-print" aria-hidden="true">
        <svg className="viewport-frame-svg" preserveAspectRatio="none">
          <rect
            x="0.5"
            y="0.5"
            width="calc(100% - 1px)"
            height="calc(100% - 1px)"
            fill="none"
            stroke="#ece6d8"
            strokeOpacity="0.28"
            strokeWidth="1"
          />
        </svg>
      </div>

      {/* Subtle film grain */}
      <div className="film-grain no-print" aria-hidden="true" />

      {/* Theme radial circle ripple */}
      {themeRipple && (
        <div
          key={themeRipple.key}
          className="theme-ripple-layer no-print"
          style={
            {
              "--ripple-x": `${themeRipple.x}px`,
              "--ripple-y": `${themeRipple.y}px`,
              backgroundColor: theme === "ocean" ? "#0b4a70" : "#111111",
            } as React.CSSProperties
          }
          aria-hidden="true"
        />
      )}

      {/* Top left: Quick View */}
      {!quickViewOpen && !activePainting && (
        <div className="no-print fixed left-7 top-7 z-50">
          <MagneticButton
            id="quick-view-trigger"
            onClick={() => setQuickViewOpen(true)}
            ariaLabel="Open Quick View quiet portfolio"
            className="flex min-h-[44px] items-center gap-2 border border-[#ece6d8]/25 bg-black/25 px-3.5 py-2 font-sans text-[11px] uppercase tracking-[0.18em] text-[#ece6d8] backdrop-blur-sm transition-colors hover:border-[#c8321f] hover:text-[#c8321f]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#c8321f]" />
            Quick View
          </MagneticButton>
        </div>
      )}

      {/* Top right: Sound (always visible everywhere) + Theme toggle */}
      <div className="no-print fixed right-7 top-7 z-[85] flex items-center gap-2.5">
        <MagneticButton
          onClick={() => void handleToggleSound()}
          ariaLabel={soundEnabled ? "Turn sound off (shortcut M)" : "Turn sound on (shortcut M)"}
          className="flex min-h-[44px] items-center gap-1.5 border border-[#ece6d8]/25 bg-black/35 px-3 font-sans text-[10px] uppercase tracking-[0.18em] text-[#ece6d8] backdrop-blur-sm transition-colors hover:border-[#c8321f]"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              soundEnabled ? "bg-[#c8321f]" : "bg-[#c0bcb2]/60"
            }`}
          />
          {soundEnabled ? "Sound on" : "Sound off"}
        </MagneticButton>

        {!quickViewOpen && !activePainting && (
          <MagneticButton
            onClick={handleToggleTheme}
            ariaLabel={`Switch theme to ${theme === "night" ? "deep blue" : "night"}`}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#ece6d8]/25 bg-black/25 backdrop-blur-sm transition-colors hover:border-[#ece6d8]"
          >
            <span
              className="h-3.5 w-3.5 rounded-full border border-[#ece6d8]/50"
              style={{
                backgroundColor: theme === "night" ? "#0b4a70" : "#111111",
              }}
            />
          </MagneticButton>
        )}
      </div>

      {/* Bottom right: Round mail button */}
      {!quickViewOpen && (
        <div className="no-print fixed bottom-7 right-7 z-50">
          <MagneticButton
            ariaLabel="Open contact form"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              openContact({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
            }}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-[#ece6d8]/35 bg-[#c8321f] text-[#ece6d8] shadow-lg shadow-black/40 transition-colors hover:bg-[#b22918]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="M3 7l9 6 9-6" />
            </svg>
          </MagneticButton>
        </div>
      )}
    </>
  );
}
