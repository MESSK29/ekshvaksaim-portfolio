"use client";

import React, { useRef, useState } from "react";
import { usePortfolioStore } from "@/app/stores/usePortfolioStore";
import { soundEngine } from "@/app/lib/audio";

const LETTERS = "EXPERIENCE".split("");

export default function ExperienceSection({ visible }: { visible: boolean }) {
  const openPainting = usePortfolioStore((s) => s.openPainting);
  const setCursor = usePortfolioStore((s) => s.setCursor);
  const [tiltLeft, setTiltLeft] = useState({ x: 0, y: 0, hover: false });
  const [tiltRight, setTiltRight] = useState({ x: 0, y: 0, hover: false });
  const leftRef = useRef<HTMLButtonElement>(null);
  const rightRef = useRef<HTMLButtonElement>(null);

  const handleMove = (
    e: React.MouseEvent<HTMLButtonElement>,
    setter: React.Dispatch<React.SetStateAction<{ x: number; y: number; hover: boolean }>>
  ) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setter({ x: px * 10, y: -py * 10, hover: true });
  };

  const handleOpen = (
    which: "work" | "projects",
    ref: React.RefObject<HTMLButtonElement | null>
  ) => {
    soundEngine.playDialClick();
    const r = ref.current?.getBoundingClientRect();
    openPainting(
      which,
      r ? { x: r.left, y: r.top, width: r.width, height: r.height } : null
    );
    try {
      window.history.pushState({ painting: which }, "", `#${which}`);
    } catch {
      // ignore history errors
    }
  };

  return (
    <div
      className="flex w-full max-w-5xl flex-col items-center px-6"
      style={{ perspective: "1200px" }}
    >
      {/* EXPERIENCE letter drop-in */}
      <h2
        className="mb-10 flex justify-center font-serif text-[clamp(2.2rem,6vw,4.6rem)] font-normal tracking-[0.16em] text-[#ece6d8]"
        aria-label="EXPERIENCE"
      >
        {LETTERS.map((ch, idx) => (
          <span
            key={idx}
            className="inline-block transition-all duration-700"
            style={{
              transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)",
              transitionDelay: `${idx * 45}ms`,
              transform: visible ? "translateY(0px)" : "translateY(-44px)",
              opacity: visible ? 1 : 0,
            }}
          >
            {ch}
          </span>
        ))}
      </h2>

      {/* Desktop: Two side-by-side square paintings */}
      <div className="hidden w-full grid-cols-2 gap-8 md:grid">
        {/* Left Painting: Work & Education */}
        <button
          ref={leftRef}
          type="button"
          onClick={() => handleOpen("work", leftRef)}
          onMouseMove={(e) => handleMove(e, setTiltLeft)}
          onMouseEnter={() => setCursor("OPEN", true)}
          onMouseLeave={() => {
            setTiltLeft({ x: 0, y: 0, hover: false });
            setCursor(null, false);
          }}
          className="group relative aspect-square w-full overflow-hidden border border-[#ece6d8]/25 bg-[#1e1b22] text-left transition-transform duration-300 ease-out focus-visible:ring-2 focus-visible:ring-[#c8321f]"
          style={{
            transform: tiltLeft.hover
              ? `translateY(-8px) rotateX(${tiltLeft.y}deg) rotateY(${tiltLeft.x}deg)`
              : "translateY(0px)",
          }}
          aria-label="Open Work and Education interactive 3D painting"
        >
          {/* Painted atmospheric depth preview */}
          <svg
            viewBox="0 0 400 400"
            className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105"
            style={{
              transform: `translate3d(${tiltLeft.x * -1.4}px, ${tiltLeft.y * 1.1}px, 0)`,
            }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="workSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1b1824" />
                <stop offset="52%" stopColor="#5b3d35" />
                <stop offset="100%" stopColor="#261f1e" />
              </linearGradient>
              <radialGradient id="dawnGlow" cx="50%" cy="56%" r="48%">
                <stop offset="0%" stopColor="#f0dfa4" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#f0dfa4" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="400" height="400" fill="url(#workSky)" />
            <rect width="400" height="400" fill="url(#dawnGlow)" />
            {/* Distant cliffs */}
            <polygon points="0,250 75,205 155,250" fill="#211d20" />
            <polygon points="260,250 340,198 400,250" fill="#1b181c" />
            {/* Long wooden perspective table */}
            <polygon points="175,245 225,245 340,400 60,400" fill="#472d1d" />
            <line x1="200" y1="245" x2="200" y2="400" stroke="#2c1a0f" strokeWidth="2" />
            {/* Glowing white timeline cord */}
            <path
              d="M 190 296 C 170 280, 232 268, 204 245"
              fill="none"
              stroke="#ece6d8"
              strokeWidth="2.5"
              opacity="0.88"
            />
            {/* Giant red rotary telephone silhouette */}
            <g transform="translate(154, 270)">
              <rect x="8" y="20" width="76" height="44" rx="6" fill="#c8321f" />
              <path d="M2 16 C12 2, 80 2, 90 16 C92 22, 82 26, 76 20 C68 12, 24 12, 16 20 C10 26, 0 22, 2 16Z" fill="#d93e2b" />
              <circle cx="46" cy="43" r="16" fill="#ece6d8" />
              <circle cx="46" cy="43" r="6" fill="#111111" />
            </g>
            {/* Open door silhouette */}
            <g transform="translate(292, 198)" opacity="0.72">
              <rect x="0" y="0" width="26" height="52" fill="none" stroke="#c99a4a" strokeWidth="2" />
              <polygon points="0,0 16,8 16,60 0,52" fill="#2d1d13" />
            </g>
          </svg>

          {/* Fine white glass box border on hover */}
          <div className="pointer-events-none absolute inset-4 border border-[#ece6d8]/0 transition-all duration-500 group-hover:inset-3 group-hover:border-[#ece6d8]/55" />

          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-7">
            <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#c99a4a]">
              01 · The cord timeline
            </p>
            <h3 className="mt-1 font-serif text-3xl text-[#ece6d8]/90 transition-colors group-hover:text-white">
              Work &amp; Education
            </h3>
          </div>
        </button>

        {/* Right Painting: Side Projects */}
        <button
          ref={rightRef}
          type="button"
          onClick={() => handleOpen("projects", rightRef)}
          onMouseMove={(e) => handleMove(e, setTiltRight)}
          onMouseEnter={() => setCursor("OPEN", true)}
          onMouseLeave={() => {
            setTiltRight({ x: 0, y: 0, hover: false });
            setCursor(null, false);
          }}
          className="group relative aspect-square w-full overflow-hidden border border-[#ece6d8]/25 bg-[#1b2733] text-left transition-transform duration-300 ease-out focus-visible:ring-2 focus-visible:ring-[#c8321f]"
          style={{
            transform: tiltRight.hover
              ? `translateY(-8px) rotateX(${tiltRight.y}deg) rotateY(${tiltRight.x}deg)`
              : "translateY(0px)",
          }}
          aria-label="Open Side Projects interactive 3D painting"
        >
          <svg
            viewBox="0 0 400 400"
            className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105"
            style={{
              transform: `translate3d(${tiltRight.x * -1.4}px, ${tiltRight.y * 1.1}px, 0)`,
            }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="fogSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1c2a36" />
                <stop offset="55%" stopColor="#5c7385" />
                <stop offset="100%" stopColor="#9db3c3" />
              </linearGradient>
            </defs>
            <rect width="400" height="400" fill="url(#fogSky)" />
            {/* Layered mountains */}
            <polygon points="0,290 120,165 250,290" fill="#212d38" />
            <polygon points="160,295 305,152 400,275 400,320" fill="#18222c" />
            {/* Sea of fog ribbons */}
            <ellipse cx="140" cy="275" rx="180" ry="38" fill="#ece6d8" opacity="0.26" />
            <ellipse cx="290" cy="295" rx="160" ry="42" fill="#ece6d8" opacity="0.22" />
            {/* Distant birds */}
            <path d="M110 120 Q116 113 122 120 Q128 113 134 120" fill="none" stroke="#111" strokeWidth="1.5" />
            <path d="M275 104 Q280 99 285 104 Q290 99 295 104" fill="none" stroke="#111" strokeWidth="1.3" />
            {/* Rock outcrop + figure in dark green coat */}
            <polygon points="120,400 165,308 242,306 292,400" fill="#171b1e" />
            <g transform="translate(182, 224)">
              <circle cx="18" cy="14" r="9" fill="#141819" />
              <path d="M6 25 L30 25 L36 74 L0 74 Z" fill="#1c3027" />
              <line x1="12" y1="74" x2="11" y2="96" stroke="#111" strokeWidth="5" />
              <line x1="24" y1="74" x2="25" y2="96" stroke="#111" strokeWidth="5" />
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-4 border border-[#ece6d8]/0 transition-all duration-500 group-hover:inset-3 group-hover:border-[#ece6d8]/55" />

          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-7">
            <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#f0dfa4]">
              02 · Floating archive
            </p>
            <h3 className="mt-1 font-serif text-3xl text-[#ece6d8]/90 transition-colors group-hover:text-white">
              Side Projects
            </h3>
          </div>
        </button>
      </div>

      {/* Mobile: Single square split on the diagonal */}
      <div className="relative aspect-square w-full max-w-[340px] overflow-hidden border border-[#ece6d8]/30 md:hidden">
        <button
          type="button"
          onClick={() => handleOpen("work", leftRef)}
          className="absolute inset-0 bg-[#2b2024] text-left"
          style={{ clipPath: "polygon(0 0, 100% 0, 0 100%)" }}
        >
          <span className="absolute left-5 top-6 font-serif text-xl text-[#ece6d8]">
            Work &amp; Education
          </span>
          <span className="absolute left-5 top-14 font-sans text-[10px] uppercase tracking-[0.2em] text-[#c99a4a]">
            Tap to open
          </span>
        </button>
        <button
          type="button"
          onClick={() => handleOpen("projects", rightRef)}
          className="absolute inset-0 bg-[#1e2f3d] text-right"
          style={{ clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }}
        >
          <span className="absolute bottom-14 right-5 font-sans text-[10px] uppercase tracking-[0.2em] text-[#f0dfa4]">
            Tap to open
          </span>
          <span className="absolute bottom-6 right-5 font-serif text-xl text-[#ece6d8]">
            Side Projects
          </span>
        </button>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom right, transparent 49.6%, rgba(236,230,216,0.55) 50%, transparent 50.4%)",
          }}
        />
      </div>
    </div>
  );
}
