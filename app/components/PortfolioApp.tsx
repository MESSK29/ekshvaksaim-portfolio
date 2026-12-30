"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Lenis from "lenis";
import {
  CALL_DEMO_SCRIPT,
  CERTIFICATES,
  PROJECTS,
  SITE,
  SKILLS,
  SOCIAL_LINKS,
  TIMELINE_STOPS,
} from "@/app/constants/content";
import { clamp, damp, smoothstep } from "@/app/lib/motion";
import { soundEngine } from "@/app/lib/audio";
import {
  type ProjectTab,
  scrollState,
  usePortfolioStore,
} from "@/app/stores/usePortfolioStore";
import { PortfolioEngine, type ProjectedRect } from "./scene/PortfolioEngine";
import HUD from "./HUD";
import CustomCursor from "./CustomCursor";
import LoadingScreen from "./LoadingScreen";
import QuickView from "./QuickView";
import ContactCard from "./ContactCard";

interface CardItem {
  id: string;
  title: string;
  tag: string;
  description: string;
  label?: string;
  buttonText?: string;
  href?: string;
}

export default function PortfolioApp() {
  const introDone = usePortfolioStore((s) => s.introDone);
  const activePainting = usePortfolioStore((s) => s.activePainting);
  const openPainting = usePortfolioStore((s) => s.openPainting);
  const closePainting = usePortfolioStore((s) => s.closePainting);
  const quickViewOpen = usePortfolioStore((s) => s.quickViewOpen);
  const setQuickViewOpen = usePortfolioStore((s) => s.setQuickViewOpen);
  const setReducedMotion = usePortfolioStore((s) => s.setReducedMotion);
  const setWebglFailed = usePortfolioStore((s) => s.setWebglFailed);
  const setCursor = usePortfolioStore((s) => s.setCursor);
  const openContact = usePortfolioStore((s) => s.openContact);
  const callDemoActive = usePortfolioStore((s) => s.callDemoActive);
  const setCallDemoActive = usePortfolioStore((s) => s.setCallDemoActive);
  const projectTab = usePortfolioStore((s) => s.projectTab);
  const setProjectTab = usePortfolioStore((s) => s.setProjectTab);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<PortfolioEngine | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const contactOpen = usePortfolioStore((s) => s.contactOpen);
  const tlRef = useRef<HTMLDivElement>(null);
  const workBtnRef = useRef<HTMLButtonElement>(null);
  const projBtnRef = useRef<HTMLButtonElement>(null);
  const footRef = useRef<HTMLElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const arcRef = useRef<HTMLDivElement>(null);
  const pickupRef = useRef<HTMLButtonElement>(null);

  const [uiProgress, setUiProgress] = useState(0);
  const [workStopIdx, setWorkStopIdx] = useState(0);
  const [hoveredLink, setHoveredLink] = useState<string | null>(null);
  const [scriptIdx, setScriptIdx] = useState(0);
  const [isTall, setIsTall] = useState(false);
  const [activeCardIdx, setActiveCardIdx] = useState<number | null>(null);
  const [tabTransitioning, setTabTransitioning] = useState(false);
  const [cardsReady, setCardsReady] = useState(false);

  const dragRef = useRef<{ active: boolean; startX: number; startYaw: number }>({
    active: false,
    startX: 0,
    startYaw: 0,
  });

  const cards: CardItem[] = useMemo(() => {
    if (projectTab === "projects") {
      return PROJECTS.map((p) => ({
        id: p.id,
        title: p.title,
        tag: p.tag,
        description: p.description,
        label: p.label,
        buttonText: p.buttonText,
        href: p.href,
      }));
    }
    if (projectTab === "skills") {
      return SKILLS.map((s) => ({
        id: s.id,
        title: s.title,
        tag: s.tag,
        description: s.items.join(" · "),
      }));
    }
    return CERTIFICATES.map((c) => ({
      id: c.id,
      title: c.title,
      tag: c.tag,
      description: c.description,
      buttonText: c.buttonText,
      href: c.href,
    }));
  }, [projectTab]);

  // Detect reduced motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      setQuickViewOpen(true);
    }
  }, [setReducedMotion, setQuickViewOpen]);

  // Initialize unified Three.js Portal Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let lastStop = -1;
    let lastProgUpdate = 0;

    try {
      const engine = new PortfolioEngine(canvas, {
        onGiantPhoneClick: () => {
          soundEngine.playDialClick();
          setScriptIdx(0);
          setCallDemoActive(true);
        },
        onPickupClick: () => {
          soundEngine.playRing();
          openContact();
        },
        onFrameUI: (data) => {
          const now = performance.now();
          if (now - lastProgUpdate > 32) {
            lastProgUpdate = now;
            setUiProgress(data.progress);
          }
          if (data.workStopIdx !== lastStop) {
            lastStop = data.workStopIdx;
            setWorkStopIdx(data.workStopIdx);
          }

          if (flashRef.current) {
            flashRef.current.style.opacity = String(data.ringFlash * 0.85);
          }

          // Position painting hitboxes over live 3D planes
          const applyRect = (el: HTMLButtonElement | null, r: ProjectedRect | null, show: boolean) => {
            if (!el) return;
            if (!r || !show) {
              el.style.visibility = "hidden";
              return;
            }
            el.style.visibility = "visible";
            el.style.transform = `translate3d(${r.x}px, ${r.y}px, 0)`;
            el.style.width = `${r.w}px`;
            el.style.height = `${r.h}px`;
          };

          const state = usePortfolioStore.getState();
          const showBtns = !state.activePainting && !state.quickViewOpen && data.progress > 0.87;
          applyRect(workBtnRef.current, data.workRect, showBtns);
          applyRect(projBtnRef.current, data.projRect, showBtns);

          if (footRef.current) {
            const f = data.footOpacity;
            footRef.current.style.opacity = String(f);
            footRef.current.style.visibility = f > 0.02 ? "visible" : "hidden";
            footRef.current.style.transform = `translate3d(0, ${(1 - f) * 52}px, 0)`;
          }

          // Position "Pick up?" button over ringing end phone
          if (pickupRef.current) {
            if (data.pickupScreen.visible && state.activePainting === "work") {
              pickupRef.current.style.visibility = "visible";
              pickupRef.current.style.transform = `translate3d(${data.pickupScreen.x}px, ${data.pickupScreen.y}px, 0) translate(-50%, -100%)`;
            } else {
              pickupRef.current.style.visibility = "hidden";
            }
          }

          // Position 3D CSS cylinder cards in Side Projects room
          if (arcRef.current && state.activePainting === "projects") {
            const F = data.cardsZ;
            const rad = Math.max(F, 680);
            const GAP = 22;
            const children = arcRef.current.children;
            for (let i = 0; i < children.length; i++) {
              const el = children[i] as HTMLElement;
              const angle = (i - (children.length - 1) / 2) * GAP;
              el.style.transform = `translateZ(${F}px) rotateY(${data.yaw - angle}deg) translateZ(${-rad}px)`;
            }
          }
        },
      });
      engineRef.current = engine;

      const onResize = () => {
        setIsTall(window.innerWidth / window.innerHeight < 0.8);
        engine.layout();
      };
      onResize();
      window.addEventListener("resize", onResize);

      return () => {
        window.removeEventListener("resize", onResize);
        engine.dispose();
        engineRef.current = null;
      };
    } catch {
      setWebglFailed(true);
    }
  }, [openContact, setCallDemoActive, setWebglFailed]);

  // Sync activePainting to engine
  useEffect(() => {
    engineRef.current?.setActiveRoom(activePainting);
    if (activePainting === "work" && tlRef.current) {
      tlRef.current.scrollTop = 0;
      scrollState.targetWorkProgress = 0;
      tlRef.current.focus({ preventScroll: true });
    }
    if (activePainting === "projects") {
      setCardsReady(false);
      const t = setTimeout(() => setCardsReady(true), 220);
      return () => clearTimeout(t);
    }
  }, [activePainting]);

  // Lenis single scroll source + mouse tracking
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ({ progress, velocity }: { progress: number; velocity: number }) => {
      if (usePortfolioStore.getState().activePainting) return;
      scrollState.targetProgress = progress;
      scrollState.velocity = velocity * 0.015;
    });

    const onMouseMove = (e: MouseEvent) => {
      const mx = (e.clientX / window.innerWidth - 0.5) * 2;
      const my = (e.clientY / window.innerHeight - 0.5) * 2;
      scrollState.mouseX = mx;
      scrollState.mouseY = my;
      if (engineRef.current && usePortfolioStore.getState().activePainting === "projects" && !dragRef.current.active) {
        engineRef.current.yawTarget = mx * 34;
      }
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.08);
      last = now;

      if (!usePortfolioStore.getState().activePainting && !usePortfolioStore.getState().quickViewOpen) {
        lenis.raf(now);
      }

      scrollState.progress = damp(scrollState.progress, scrollState.targetProgress, 5.5, dt);
      scrollState.smoothVelocity = damp(scrollState.smoothVelocity, scrollState.velocity, 6.5, dt);
      scrollState.velocity *= 0.88;
      scrollState.smoothMouseX = damp(scrollState.smoothMouseX, scrollState.mouseX, 4.5, dt);
      scrollState.smoothMouseY = damp(scrollState.smoothMouseY, scrollState.mouseY, 4.5, dt);

      soundEngine.updateScroll(scrollState.smoothVelocity);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouseMove);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Stop Lenis whenever an overlay or painting is open so wheel/touch work inside them and 3D scroll stays exact
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (quickViewOpen || contactOpen || activePainting !== null) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [quickViewOpen, contactOpen, activePainting]);

  // Escape & browser Back button
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activePainting) {
        closePainting();
      }
      if (activePainting === "projects" && engineRef.current) {
        if (e.key === "ArrowRight") {
          engineRef.current.yawTarget = clamp(engineRef.current.yawTarget + 22, -50, 50);
        } else if (e.key === "ArrowLeft") {
          engineRef.current.yawTarget = clamp(engineRef.current.yawTarget - 22, -50, 50);
        }
      }
    };
    const onPop = () => {
      if (activePainting) closePainting();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
    };
  }, [activePainting, closePainting]);

  // Call demo typed conversation timer
  useEffect(() => {
    if (!callDemoActive) return;
    const t = setTimeout(() => {
      if (scriptIdx < CALL_DEMO_SCRIPT.length - 1) setScriptIdx((i) => i + 1);
    }, 2600);
    return () => clearTimeout(t);
  }, [callDemoActive, scriptIdx]);

  const handleOpenPainting = (which: "work" | "projects") => {
    soundEngine.playDialClick();
    openPainting(which);
    try {
      window.history.pushState({ painting: which }, "", `#${which}`);
    } catch {
      // ignore
    }
  };

  const handleTabSwitch = (nextTab: ProjectTab) => {
    if (nextTab === projectTab) return;
    soundEngine.playDialClick();
    setTabTransitioning(true);
    setTimeout(() => {
      setProjectTab(nextTab);
      setActiveCardIdx(null);
      if (engineRef.current) engineRef.current.yawTarget = 0;
      setTabTransitioning(false);
    }, 280);
  };

  const jumpToStop = (idx: number) => {
    soundEngine.playDialClick();
    const t = idx / (TIMELINE_STOPS.length - 1);
    scrollState.targetWorkProgress = t;
    if (tlRef.current) {
      const max = tlRef.current.scrollHeight - tlRef.current.clientHeight;
      tlRef.current.scrollTo({ top: max * t, behavior: "smooth" });
    }
  };

  const heroFade = 1 - smoothstep(0.05, 0.16, uiProgress);
  const heroWords = SITE.heroHeadline.split(" ");
  let letterCounter = 0;
  const currentDemoLine = CALL_DEMO_SCRIPT[scriptIdx];

  return (
    <main className="relative min-h-[750vh] w-full bg-[var(--bg-primary)] text-[#ece6d8]">
      {/* Unified WebGL Multi-Scene Portal Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-0 block h-full w-full transition-all duration-700"
        style={{
          opacity: quickViewOpen ? 0.25 : 1,
          filter: quickViewOpen ? "blur(10px)" : "none",
          pointerEvents: "none",
        }}
        aria-hidden="true"
      />

      {/* Warm light wash passing through window */}
      <div
        ref={flashRef}
        className="pointer-events-none fixed inset-0 z-10 bg-[#f0dfa4] opacity-0"
        aria-hidden="true"
      />

      {/* HERO (0% to 12%) */}
      <section
        className="fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center"
        style={{
          opacity: heroFade,
          pointerEvents: heroFade > 0.15 && !quickViewOpen && !activePainting ? "auto" : "none",
          transform: `translate3d(0, ${-uiProgress * 220}px, 0) scale(${1 + uiProgress * 1.4})`,
        }}
        aria-label="Introduction"
      >
        <h1 className="max-w-4xl font-serif text-[clamp(2.5rem,6.4vw,5.4rem)] font-normal leading-[1.06] tracking-tight text-[#ece6d8] drop-shadow-[0_4px_24px_rgba(0,0,0,0.55)]">
          {heroWords.map((word, wIdx) => (
            <span key={wIdx} className="mr-[0.26em] inline-block overflow-hidden whitespace-nowrap">
              {word.split("").map((char, cIdx) => {
                const idx = letterCounter++;
                return (
                  <span
                    key={cIdx}
                    className="inline-block transition-all duration-700"
                    style={{
                      transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
                      transitionDelay: `${idx * 30}ms`,
                      transform: introDone
                        ? "translateY(0%) rotate(0deg)"
                        : "translateY(115%) rotate(5deg)",
                      opacity: introDone ? 1 : 0,
                    }}
                  >
                    {char}
                  </span>
                );
              })}
            </span>
          ))}
        </h1>

        <p
          className="mt-6 max-w-2xl font-sans text-[clamp(0.95rem,1.8vw,1.25rem)] font-light tracking-wide text-[#c0bcb2] transition-all duration-1000"
          style={{
            opacity: introDone ? 1 : 0,
            transform: introDone ? "translateY(0)" : "translateY(14px)",
            transitionDelay: "650ms",
          }}
        >
          {SITE.heroSubline}
        </p>

        <div
          className="mt-14 flex flex-col items-center gap-2 font-sans text-[10px] uppercase tracking-[0.28em] text-[#c0bcb2]/80 transition-opacity duration-1000"
          style={{ opacity: introDone ? 1 : 0, transitionDelay: "950ms" }}
        >
          <span>Scroll to answer</span>
          <span className="h-8 w-[1px] bg-gradient-to-b from-[#c8321f] to-transparent" />
        </div>
      </section>

      {/* PAINTING HITBOXES OVERLIVE 3D PORTALS */}
      <button
        ref={workBtnRef}
        type="button"
        aria-label="Open Work and Education"
        onClick={() => handleOpenPainting("work")}
        onPointerEnter={() => {
          engineRef.current?.setHoveredPainting("work");
          setCursor("OPEN", true);
        }}
        onPointerLeave={() => {
          engineRef.current?.setHoveredPainting(null);
          setCursor(null, false);
        }}
        className="group fixed left-0 top-0 z-20 text-left"
        style={{
          visibility: "hidden",
          clipPath: isTall ? "polygon(0 0, 0 100%, 100% 100%)" : undefined,
        }}
      >
        <span
          className={`absolute font-serif font-medium text-[#ece6d8]/85 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] transition-opacity duration-300 group-hover:text-white group-hover:opacity-100 ${
            isTall ? "bottom-[6%] left-[7%] text-lg leading-tight" : "bottom-[7%] left-[9%] text-[clamp(22px,4.2vmin,44px)] leading-[1.04]"
          }`}
        >
          Work
          <br />
          and
          <br />
          Education
        </span>
      </button>

      <button
        ref={projBtnRef}
        type="button"
        aria-label="Open Side Projects"
        onClick={() => handleOpenPainting("projects")}
        onPointerEnter={() => {
          engineRef.current?.setHoveredPainting("projects");
          setCursor("OPEN", true);
        }}
        onPointerLeave={() => {
          engineRef.current?.setHoveredPainting(null);
          setCursor(null, false);
        }}
        className="group fixed left-0 top-0 z-20 text-right"
        style={{
          visibility: "hidden",
          clipPath: isTall ? "polygon(0 0, 100% 0, 100% 100%)" : undefined,
        }}
      >
        <span
          className={`absolute font-serif font-medium text-[#ece6d8]/85 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] transition-opacity duration-300 group-hover:text-white group-hover:opacity-100 ${
            isTall ? "right-[7%] top-[6%] text-lg leading-tight" : "bottom-[7%] right-[9%] text-[clamp(22px,4.2vmin,44px)] leading-[1.04]"
          }`}
        >
          Side
          <br />
          Projects
        </span>
      </button>

      {/* ENDING QUOTE & LINKS (90% to 100%) */}
      <footer
        ref={footRef}
        className="fixed bottom-8 left-0 right-0 z-20 px-6 text-center md:px-24"
        style={{ opacity: 0, visibility: "hidden" }}
        aria-label="Closing quote and links"
      >
        <q className="block font-serif text-[clamp(18px,2.8vmin,28px)] leading-snug text-[#ece6d8]">
          {SITE.quote}
        </q>
        <small className="mt-1 block font-sans text-xs uppercase tracking-[0.22em] text-[#c0bcb2]">
          {SITE.quoteAuthor}
        </small>
        <nav
          aria-label="Social links"
          className="mt-3 flex flex-wrap items-center justify-center gap-x-8 gap-y-2"
        >
          {SOCIAL_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noopener noreferrer" : undefined}
              onMouseEnter={() => {
                setHoveredLink(link.hoverLabel);
                setCursor(null, true);
              }}
              onMouseLeave={() => {
                setHoveredLink(null);
                setCursor(null, false);
              }}
              className="flex min-h-[44px] items-center font-serif text-lg text-[#ece6d8] transition-all duration-300 hover:tracking-[0.12em] hover:text-[#c8321f]"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="h-4 font-sans text-[10px] uppercase tracking-[0.22em] text-[#c99a4a]">
          {hoveredLink ?? ""}
        </div>
      </footer>

      {/* CLOSE PORTAL X BUTTON */}
      {activePainting && (
        <button
          type="button"
          onClick={closePainting}
          aria-label="Close and go back"
          className="fixed left-7 top-7 z-[60] flex h-12 w-12 items-center justify-center text-[#ece6d8] mix-blend-difference transition-transform duration-500 hover:scale-110"
        >
          <svg viewBox="0 0 52 52" width="38" height="38" stroke="currentColor" strokeWidth="2.4">
            <path d="m9 9 34 34M43 9 9 43" />
          </svg>
        </button>
      )}

      {/* WORK & EDUCATION OVERLAY (scrolls the seamless portal) */}
      {activePainting === "work" && (
        <>
          <div
            ref={tlRef}
            data-lenis-prevent
            tabIndex={0}
            role="region"
            aria-label="Career timeline. Scroll to travel through it."
            onScroll={(e) => {
              const el = e.currentTarget;
              const max = el.scrollHeight - el.clientHeight;
              if (max > 0) scrollState.targetWorkProgress = clamp(el.scrollTop / max);
            }}
            onClick={(e) => engineRef.current?.handleWorkClick(e.clientX, e.clientY)}
            className="fixed inset-0 z-30 h-[100dvh] overflow-y-auto overscroll-contain touch-pan-y outline-none"
          >
            <div className="h-[900vh] w-full" />
          </div>

          {/* 8-stop clickable progress rail */}
          <nav
            aria-label="Timeline stops"
            className="fixed right-7 top-1/2 z-40 flex -translate-y-1/2 flex-col items-end gap-3.5"
          >
            {TIMELINE_STOPS.map((stop, idx) => {
              const active = workStopIdx === idx;
              return (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => jumpToStop(idx)}
                  className="group flex items-center gap-2.5 text-right"
                >
                  <span
                    className={`hidden font-sans text-[10px] uppercase tracking-[0.16em] transition-opacity sm:inline ${
                      active ? "text-[#ece6d8] opacity-100" : "text-[#c0bcb2] opacity-0 group-hover:opacity-80"
                    }`}
                  >
                    {stop.year}
                  </span>
                  <span
                    className={`block rounded-full transition-all ${
                      active
                        ? "h-2.5 w-2.5 bg-[#c8321f]"
                        : "h-1.5 w-1.5 bg-[#ece6d8]/50 group-hover:bg-[#ece6d8]"
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* "Pick up?" floating button over final ringing phone */}
          <button
            ref={pickupRef}
            type="button"
            onClick={() => {
              soundEngine.playRing();
              openContact();
            }}
            style={{ visibility: "hidden" }}
            className="fixed left-0 top-0 z-40 rounded-full border border-[#c8321f] bg-[#c8321f] px-4 py-1.5 font-sans text-[11px] uppercase tracking-[0.2em] text-[#ece6d8] shadow-xl transition-transform hover:scale-105"
          >
            Pick up?
          </button>

          {!callDemoActive && (
            <div className="pointer-events-none fixed bottom-7 left-1/2 z-40 -translate-x-1/2 text-center font-sans text-[10px] uppercase tracking-[0.22em] text-[#ece6d8]/80 drop-shadow">
              Scroll to travel · Click the red phone for a demo
            </div>
          )}

          {callDemoActive && currentDemoLine && (
            <div
              className="fixed bottom-8 left-1/2 z-50 w-[min(92vw,540px)] -translate-x-1/2 border border-[#ece6d8]/25 bg-black/80 p-5 backdrop-blur-md"
              role="region"
              aria-label="Scripted demo conversation"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#c8321f]">
                  Scripted demo
                </span>
                <button
                  type="button"
                  onClick={() => setCallDemoActive(false)}
                  className="font-sans text-[10px] uppercase tracking-[0.18em] text-[#c0bcb2] hover:text-[#ece6d8]"
                >
                  Skip
                </button>
              </div>
              <p className="font-sans text-xs uppercase tracking-[0.16em] text-[#c99a4a]">
                {currentDemoLine.speaker}
              </p>
              <p className="mt-1 font-serif text-lg leading-snug text-[#ece6d8]">
                {currentDemoLine.text}
              </p>
            </div>
          )}
        </>
      )}

      {/* SIDE PROJECTS 3D CYLINDER CARDS OVERLAY */}
      {activePainting === "projects" && (
        <div
          role="region"
          aria-label="Projects, skills and certificates"
          onPointerDown={(e) => {
            if (e.pointerType === "mouse") return;
            dragRef.current = {
              active: true,
              startX: e.clientX,
              startYaw: engineRef.current?.yawTarget ?? 0,
            };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active || !engineRef.current) return;
            engineRef.current.yawTarget = clamp(
              dragRef.current.startYaw - (e.clientX - dragRef.current.startX) * 0.12,
              -50,
              50
            );
          }}
          onPointerUp={() => {
            dragRef.current.active = false;
          }}
          onWheel={(e) => {
            if (!engineRef.current) return;
            engineRef.current.yawTarget = clamp(
              engineRef.current.yawTarget + (e.deltaY + e.deltaX) * 0.05,
              -50,
              50
            );
          }}
          className="fixed inset-0 z-30 overflow-hidden touch-none"
        >
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              perspective: "1000px",
              perspectiveOrigin: "50% 39%",
            }}
            onPointerEnter={() => setCursor("DRAG", false)}
            onPointerLeave={() => setCursor(null, false)}
          >
            <div
              ref={arcRef}
              className="absolute left-1/2 top-[39%]"
              style={{ transformStyle: "preserve-3d" }}
            >
              {cards.map((card, idx) => {
                const isOpen = activeCardIdx === idx;
                return (
                  <div
                    key={card.id}
                    style={{
                      transformStyle: "preserve-3d",
                      opacity: tabTransitioning || !cardsReady ? 0 : 1,
                      marginTop: tabTransitioning || !cardsReady ? "120px" : "0px",
                      transition: `opacity 0.45s ease ${idx * 70}ms, margin-top 0.55s cubic-bezier(0.22,1,0.36,1) ${idx * 70}ms`,
                    }}
                    className="group absolute -left-[134px] -top-[66px] h-[132px] w-[268px]"
                  >
                    <article
                      tabIndex={0}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest("a")) return;
                        setActiveCardIdx(isOpen ? null : idx);
                      }}
                      onMouseEnter={() => setActiveCardIdx(idx)}
                      onMouseLeave={() => setActiveCardIdx(null)}
                      className={`absolute inset-x-0 bottom-0 flex min-h-[132px] cursor-pointer flex-col justify-end border-[1.5px] border-[#16181a] p-3.5 text-[#16181a] transition-all duration-300 ${
                        isOpen ? "scale-110 bg-[#fffffff5]" : "bg-[#ffffff88] hover:scale-110 hover:bg-[#fffffff5]"
                      }`}
                    >
                      <time className="absolute -left-[1.5px] -top-[34px] whitespace-nowrap border-[1.5px] border-[#16181a] bg-[#ffffff90] px-2.5 py-0.5 text-sm">
                        {card.tag}
                      </time>
                      <h3 className="m-0 font-serif text-[28px] font-medium leading-[1.04]">
                        {card.title}
                      </h3>
                      <div
                        className="grid transition-[grid-template-rows] duration-300"
                        style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                      >
                        <section
                          data-lenis-prevent
                          className="max-h-[240px] overflow-y-auto overscroll-contain text-[14px] leading-snug"
                        >
                          <p className="my-2">{card.description}</p>
                          {card.href && card.buttonText ? (
                            <a
                              href={card.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block bg-[#16181a] px-3.5 py-2 text-xs uppercase tracking-[0.14em] text-white hover:bg-[#c8321f]"
                            >
                              {card.buttonText} ↗
                            </a>
                          ) : card.label ? (
                            <em className="inline-block border border-[#16181a] px-3 py-1.5 text-xs not-italic uppercase tracking-[0.12em]">
                              {card.label}
                            </em>
                          ) : null}
                        </section>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tagline & Set switcher */}
          <div className="pointer-events-none fixed bottom-7 left-0 right-0 z-40 grid justify-items-center gap-2.5 px-5">
            <p className="rounded-full bg-black/60 px-4 py-1.5 font-serif text-base text-white backdrop-blur-sm">
              &ldquo;{SITE.sideProjectsTagline}&rdquo;
            </p>
            <div className="pointer-events-auto flex rounded-full bg-black/65 p-1 backdrop-blur-md">
              {(["projects", "skills", "certificates"] as const).map((t) => {
                const active = projectTab === t;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleTabSwitch(t)}
                    className={`min-h-[40px] rounded-full px-4 text-xs uppercase tracking-[0.16em] transition-colors ${
                      active ? "bg-white text-[#111]" : "text-white/85 hover:text-white"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 750vh scroll track */}
      <div className="h-[750vh] w-full" aria-hidden="true" />

      <HUD />
      <CustomCursor />
      <LoadingScreen />
      <QuickView />
      <ContactCard />
    </main>
  );
}
