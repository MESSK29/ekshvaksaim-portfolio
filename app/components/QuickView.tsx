"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CERTIFICATES,
  QUIET_VIEW,
  SITE,
  SKILLS,
  SOCIAL_LINKS,
} from "@/app/constants/content";
import { usePortfolioStore } from "@/app/stores/usePortfolioStore";

export default function QuickView() {
  const open = usePortfolioStore((s) => s.quickViewOpen);
  const setQuickViewOpen = usePortfolioStore((s) => s.setQuickViewOpen);
  const webglFailed = usePortfolioStore((s) => s.webglFailed);
  const openContact = usePortfolioStore((s) => s.openContact);
  const containerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    // Focus scrollable dialog container so keyboard scrolling (arrows, Space, PgDn, Home/End) works immediately
    containerRef.current?.focus({ preventScroll: true });
    if (containerRef.current) containerRef.current.scrollTop = 0;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !webglFailed) {
        setQuickViewOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      document.getElementById("quick-view-trigger")?.focus({ preventScroll: true });
    };
  }, [open, setQuickViewOpen, webglFailed]);

  if (!open || !mounted) return null;

  const resumeLink = SOCIAL_LINKS.find((l) => l.label === "Resume")?.href ?? "#";
  const githubLink = SOCIAL_LINKS.find((l) => l.label === "GitHub")?.href ?? "#";
  const linkedinLink = SOCIAL_LINKS.find((l) => l.label === "LinkedIn")?.href ?? "#";
  const leetcodeLink = SOCIAL_LINKS.find((l) => l.label === "LeetCode")?.href ?? "#";

  return createPortal(
    <div
      ref={containerRef}
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-label="Quick view"
      tabIndex={-1}
      className="quick-view-root fixed inset-0 z-[60] h-[100dvh] overflow-y-auto overscroll-contain touch-pan-y bg-[#111214] text-[#ece6d8] outline-none"
    >
      {/* Top sticky controls */}
      <div className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-[#111214]/90 px-6 py-4 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setQuickViewOpen(false)}
          className="min-h-[44px] font-sans text-xs uppercase tracking-[0.18em] text-[#ece6d8] transition-colors hover:text-[#c8321f]"
        >
          {webglFailed ? "quiet version" : "back to 3d ↺"}
        </button>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => window.print()}
            className="hidden font-sans text-xs uppercase tracking-[0.16em] text-[#c0bcb2] transition-colors hover:text-[#ece6d8] sm:inline-block"
          >
            print resume
          </button>
          <a
            href={`mailto:${SITE.email}`}
            className="font-sans text-xs uppercase tracking-[0.16em] text-[#c8321f] transition-colors hover:text-[#ece6d8]"
          >
            email me
          </a>
        </div>
      </div>

      <article className="mx-auto max-w-[940px] px-6 pb-28 pt-16 text-[17px] leading-[1.75] md:px-10">
        {/* Hero with thin horizon and tiny figure on a hill */}
        <header className="mb-20">
          <div className="mb-10 w-full overflow-hidden">
            <svg
              viewBox="0 0 860 90"
              className="h-20 w-full text-[#ece6d8]"
              aria-hidden="true"
            >
              {/* Soft horizon curve with hill */}
              <path
                d="M0 78 Q 220 78, 360 72 Q 430 48, 495 72 Q 640 78, 860 78"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.4"
                strokeWidth="1.2"
              />
              {/* Tiny figure standing on hill */}
              <g transform="translate(428, 34)">
                <circle cx="0" cy="4" r="3" fill="currentColor" opacity="0.88" />
                <path
                  d="M-3 8 L3 8 L5 24 L-5 24 Z"
                  fill="currentColor"
                  opacity="0.85"
                />
                <line x1="-2" y1="24" x2="-2.5" y2="30" stroke="currentColor" strokeWidth="1.2" />
                <line x1="2" y1="24" x2="2.5" y2="30" stroke="currentColor" strokeWidth="1.2" />
              </g>
              {/* Distant tiny bird */}
              <path
                d="M610 26 Q615 21 620 26 Q625 21 630 26"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.45"
                strokeWidth="1.1"
              />
              {/* Red subtle dot / star */}
              <circle cx="210" cy="30" r="2" fill="#c8321f" opacity="0.85" />
            </svg>
          </div>

          <h1 className="font-serif text-[clamp(2.4rem,5.5vw,4.2rem)] font-normal lowercase leading-[1.06] tracking-tight text-[#ece6d8]">
            {QUIET_VIEW.heroTitle}
          </h1>
          <p className="mt-4 font-hand text-[clamp(1.6rem,2.8vw,2.2rem)] text-[#c8321f]">
            {QUIET_VIEW.heroSignature}
          </p>
        </header>

        {/* I · the road */}
        <section className="mb-24" aria-labelledby="qv-road">
          <h2
            id="qv-road"
            className="mb-8 font-serif text-3xl font-normal lowercase text-[#ece6d8]"
          >
            <span className="mr-3 text-base text-[#c0bcb2]">i ·</span>
            the road
          </h2>

          <div className="relative ml-2 border-l border-dashed border-[#ece6d8]/30 pl-8">
            {QUIET_VIEW.road.map((item, i) => (
              <div key={`${item.year}-${item.title}-${i}`} className="relative mb-8 last:mb-0">
                {/* Four-point star marker */}
                <svg
                  viewBox="0 0 16 16"
                  className="absolute -left-[40.5px] top-1.5 h-4 w-4 text-[#c8321f]"
                  aria-hidden="true"
                >
                  <path
                    d="M8 0 L9.8 6.2 L16 8 L9.8 9.8 L8 16 L6.2 9.8 L0 8 L6.2 6.2 Z"
                    fill="currentColor"
                  />
                </svg>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-sans text-sm tracking-wide text-[#c0bcb2]">
                    {item.year} ·
                  </span>
                  <strong className="font-serif text-2xl font-medium lowercase text-[#ece6d8]">
                    {item.title}
                  </strong>
                  <span className="text-[#c0bcb2]">· {item.note}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* II · hello */}
        <section className="relative mb-24" aria-labelledby="qv-hello">
          <h2
            id="qv-hello"
            className="mb-6 font-serif text-3xl font-normal lowercase text-[#ece6d8]"
          >
            <span className="mr-3 text-base text-[#c0bcb2]">ii ·</span>
            hello
          </h2>

          <div className="grid gap-8 md:grid-cols-[1fr_220px]">
            <div className="space-y-5 text-[#ece6d8]/92">
              {QUIET_VIEW.bioParagraphs.map((p, idx) => (
                <p key={idx} className="lowercase">
                  {p}
                </p>
              ))}
              <div className="space-y-1.5 pt-1 text-[#c0bcb2]">
                <p className="lowercase text-[#ece6d8]">lately,</p>
                {QUIET_VIEW.lately.map((line, idx) => (
                  <p key={idx} className="pl-2 lowercase">
                    {line}
                  </p>
                ))}
              </div>
              <p className="pt-2 lowercase">{QUIET_VIEW.bioClosing}</p>
            </div>

            {/* Desktop red handwritten margin notes */}
            <aside className="hidden flex-col justify-center gap-10 md:flex" aria-hidden="true">
              <div className="relative">
                <p className="font-hand text-[1.25rem] leading-snug text-[#c8321f]">
                  {QUIET_VIEW.marginNotes[0]}
                </p>
                <svg viewBox="0 0 80 28" className="mt-1 h-7 w-20 text-[#c8321f]">
                  <path
                    d="M72 4 Q 36 16, 6 12 M 14 7 L 5 12 L 13 18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div className="relative">
                <p className="font-hand text-[1.25rem] leading-snug text-[#c8321f]">
                  {QUIET_VIEW.marginNotes[1]}
                </p>
                <svg viewBox="0 0 80 28" className="mt-1 h-7 w-20 text-[#c8321f]">
                  <path
                    d="M68 20 Q 34 8, 6 14 M 15 9 L 6 14 L 14 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </aside>
          </div>
        </section>

        {/* III · things i've made */}
        <section className="relative mb-24" aria-labelledby="qv-works">
          <h2
            id="qv-works"
            className="mb-8 font-serif text-3xl font-normal lowercase text-[#ece6d8]"
          >
            <span className="mr-3 text-base text-[#c0bcb2]">iii ·</span>
            things i&apos;ve made
          </h2>

          <div className="divide-y divide-[#ece6d8]/15 border-y border-[#ece6d8]/15">
            {QUIET_VIEW.works.map((work) => (
              <div
                key={work.title}
                className="flex flex-col justify-between gap-3 py-6 sm:flex-row sm:items-baseline"
              >
                <div className="max-w-xl">
                  <h3 className="font-serif text-[1.85rem] font-normal lowercase leading-tight text-[#ece6d8]">
                    {work.title}
                  </h3>
                  <p className="mt-1 lowercase text-[#c0bcb2]">{work.line}</p>
                </div>
                <div className="shrink-0 font-sans text-sm lowercase tracking-wide">
                  {"href" in work && work.href ? (
                    <a
                      href={work.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#ece6d8] underline decoration-[#c8321f]/60 underline-offset-4 transition-colors hover:text-[#c8321f]"
                    >
                      {work.linkText}
                    </a>
                  ) : (
                    <span className="italic text-[#c0bcb2]">
                      {"label" in work ? work.label : ""}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-3 pl-2" aria-hidden="true">
            <svg viewBox="0 0 46 36" className="h-9 w-11 text-[#c8321f]">
              <path
                d="M42 30 Q 10 30, 12 6 M 6 13 L 12 5 L 18 13"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <p className="font-hand text-[1.45rem] text-[#c8321f]">{QUIET_VIEW.worksNote}</p>
          </div>
        </section>

        {/* IV · tools & small proofs */}
        <section className="mb-24" aria-labelledby="qv-tools">
          <h2
            id="qv-tools"
            className="mb-8 font-serif text-3xl font-normal lowercase text-[#ece6d8]"
          >
            <span className="mr-3 text-base text-[#c0bcb2]">iv ·</span>
            tools &amp; small proofs
          </h2>

          {/* Five skill groups in two columns */}
          <div className="mb-12 grid gap-x-10 gap-y-5 sm:grid-cols-2">
            {SKILLS.map((group) => (
              <div key={group.id}>
                <h3 className="font-serif text-xl lowercase text-[#ece6d8]">
                  {group.title}
                </h3>
                <p className="mt-1 lowercase text-[#c0bcb2]">
                  {group.items.join(", ")}
                </p>
              </div>
            ))}
          </div>

          {/* Certificates */}
          <div className="mb-10 divide-y divide-[#ece6d8]/12 border-t border-[#ece6d8]/12">
            {CERTIFICATES.map((cert) => (
              <div
                key={cert.id}
                className="flex items-baseline justify-between gap-4 py-3.5"
              >
                <div>
                  <span className="font-serif text-xl lowercase text-[#ece6d8]">
                    {cert.title}
                  </span>
                  <span className="ml-2 text-sm lowercase text-[#c0bcb2]">
                    · {cert.description}
                  </span>
                </div>
                <a
                  href={cert.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 font-sans text-sm lowercase text-[#ece6d8] underline decoration-[#c8321f]/60 underline-offset-4 transition-colors hover:text-[#c8321f]"
                >
                  view ↗
                </a>
              </div>
            ))}
          </div>

          {/* Open source, competitive programming, ETV Yuva */}
          <ul className="space-y-3 lowercase text-[#c0bcb2]">
            {QUIET_VIEW.extras.map((line) => (
              <li key={line} className="flex items-baseline gap-2.5">
                <span className="text-[#c8321f]" aria-hidden="true">
                  ✦
                </span>
                <span>{line}</span>
              </li>
            ))}
            <li className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <span className="text-[#c8321f]" aria-hidden="true">
                ✦
              </span>
              <span>{QUIET_VIEW.mediaFeature.text} ·</span>
              <a
                href={QUIET_VIEW.mediaFeature.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#ece6d8] underline decoration-[#c8321f]/60 underline-offset-4 transition-colors hover:text-[#c8321f]"
              >
                {QUIET_VIEW.mediaFeature.linkText}
              </a>
            </li>
          </ul>
        </section>

        {/* V · closing */}
        <footer className="border-t border-[#ece6d8]/20 pt-14" aria-labelledby="qv-closing">
          <h2 id="qv-closing" className="sr-only">
            closing
          </h2>
          <blockquote className="mb-10">
            <p className="font-serif text-[clamp(1.6rem,3.4vw,2.6rem)] italic leading-snug text-[#ece6d8]">
              &ldquo;{SITE.quote}&rdquo;
            </p>
            <footer className="mt-2 font-sans text-sm tracking-wide text-[#c0bcb2]">
              — {SITE.quoteAuthor}
            </footer>
          </blockquote>

          <div className="mb-6">
            <button
              type="button"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                openContact({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
              }}
              className="font-serif text-[clamp(2rem,4vw,3.2rem)] lowercase text-[#ece6d8] underline decoration-[#c8321f] decoration-2 underline-offset-8 transition-colors hover:text-[#c8321f]"
            >
              write to me →
            </button>
          </div>

          <nav
            aria-label="Quick view links"
            className="flex flex-wrap items-center gap-x-3 gap-y-2 font-sans text-sm lowercase tracking-wide text-[#c0bcb2]"
          >
            <a href={resumeLink} target="_blank" rel="noopener noreferrer" className="hover:text-[#ece6d8]">
              resume
            </a>
            <span aria-hidden="true">·</span>
            <a href={githubLink} target="_blank" rel="noopener noreferrer" className="hover:text-[#ece6d8]">
              github
            </a>
            <span aria-hidden="true">·</span>
            <a href={linkedinLink} target="_blank" rel="noopener noreferrer" className="hover:text-[#ece6d8]">
              linkedin
            </a>
            <span aria-hidden="true">·</span>
            <a href={leetcodeLink} target="_blank" rel="noopener noreferrer" className="hover:text-[#ece6d8]">
              leetcode
            </a>
          </nav>

          <p className="mt-10 font-hand text-[1.6rem] text-[#c8321f]">
            {QUIET_VIEW.closingNote}
          </p>
        </footer>
      </article>
    </div>,
    document.body
  );
}
