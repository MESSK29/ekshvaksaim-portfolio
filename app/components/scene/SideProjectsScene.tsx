"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  CERTIFICATES,
  PROJECTS,
  SITE,
  SKILLS,
} from "@/app/constants/content";
import { clamp, damp } from "@/app/lib/motion";
import { getCloudTexture } from "@/app/lib/textures";
import { soundEngine } from "@/app/lib/audio";
import {
  type ProjectTab,
  scrollState,
  usePortfolioStore,
} from "@/app/stores/usePortfolioStore";

function CoatFigure({ headTurn }: { headTurn: number }) {
  const coatRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    if (bodyRef.current) {
      // Gentle breathing
      bodyRef.current.position.y = 0.02 * Math.sin(t * 1.4);
    }
    if (coatRef.current) {
      // Coat sway in mountain wind
      coatRef.current.rotation.z = Math.sin(t * 1.7) * 0.04;
      coatRef.current.rotation.x = 0.04 + Math.sin(t * 1.2) * 0.03;
    }
    if (headRef.current) {
      headRef.current.rotation.y = damp(headRef.current.rotation.y, headTurn, 4, dt);
    }
  });

  return (
    <group position={[0, -1.25, -2.6]} rotation={[0, Math.PI, 0]}>
      {/* Rock outcrop */}
      <mesh position={[0, -0.55, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.45, 1]} />
        <meshStandardMaterial color="#1f2428" roughness={0.94} />
      </mesh>

      <group ref={bodyRef} position={[0, 0.42, 0]}>
        {/* Legs */}
        <mesh position={[-0.14, 0.5, 0]}>
          <cylinderGeometry args={[0.09, 0.08, 1.0, 10]} />
          <meshStandardMaterial color="#14181a" roughness={0.85} />
        </mesh>
        <mesh position={[0.14, 0.5, 0]}>
          <cylinderGeometry args={[0.09, 0.08, 1.0, 10]} />
          <meshStandardMaterial color="#14181a" roughness={0.85} />
        </mesh>

        {/* Dark green coat torso & fluttering hem */}
        <mesh ref={coatRef} position={[0, 1.38, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.46, 1.35, 14]} />
          <meshStandardMaterial color="#1c3027" roughness={0.82} />
        </mesh>

        {/* Shoulders */}
        <mesh position={[0, 1.98, 0]} castShadow>
          <boxGeometry args={[0.66, 0.24, 0.3]} />
          <meshStandardMaterial color="#1c3027" roughness={0.8} />
        </mesh>

        {/* Head turning softly towards active card */}
        <group ref={headRef} position={[0, 2.26, 0]}>
          <mesh>
            <sphereGeometry args={[0.19, 16, 16]} />
            <meshStandardMaterial color="#1e1b18" roughness={0.78} />
          </mesh>
          {/* Wind-blown hair crest */}
          <mesh position={[0.04, 0.14, -0.02]} rotation={[0.1, 0, -0.22]}>
            <sphereGeometry args={[0.18, 12, 10]} />
            <meshStandardMaterial color="#111112" roughness={0.9} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function SeaOfFog() {
  const fogTex = useMemo(() => getCloudTexture(), []);
  const groupRef = useRef<THREE.Group>(null);
  const birdsRef = useRef<THREE.Group>(null);

  const layers = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        x: (Math.sin(i * 3.1) * 14),
        y: -1.6 + (i % 3) * 0.45,
        z: -5 - i * 1.9,
        scale: 11 + (i % 4) * 3.2,
        speed: 0.12 + (i % 5) * 0.04,
      })),
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.children.forEach((child, idx) => {
        const l = layers[idx];
        if (!l) return;
        child.position.x = l.x + Math.sin(t * l.speed + idx) * 2.2;
      });
    }
    if (birdsRef.current) {
      birdsRef.current.children.forEach((bird, idx) => {
        const x = ((t * (0.55 + idx * 0.15) + idx * 5) % 26) - 13;
        bird.position.x = x;
        bird.position.y = 3.2 + idx * 0.45 + Math.sin(t * 2.6 + idx) * 0.25;
      });
    }
  });

  return (
    <group>
      {/* Distant mountain ridges */}
      {[
        { pos: [-11, -1.8, -18] as [number, number, number], r: 10, h: 7.5, c: "#1d262e" },
        { pos: [12, -2.0, -21] as [number, number, number], r: 12, h: 8.5, c: "#192229" },
        { pos: [0, -2.4, -28] as [number, number, number], r: 17, h: 11, c: "#232e38" },
      ].map((m, idx) => (
        <mesh key={idx} position={m.pos}>
          <coneGeometry args={[m.r, m.h, 6]} />
          <meshStandardMaterial color={m.c} roughness={0.95} />
        </mesh>
      ))}

      {/* Drifting fog planes */}
      <group ref={groupRef}>
        {layers.map((l, idx) => (
          <mesh key={idx} position={[l.x, l.y, l.z]}>
            <planeGeometry args={[l.scale * 1.9, l.scale * 0.7]} />
            <meshBasicMaterial
              map={fogTex}
              color="#9db3c3"
              transparent
              opacity={0.28}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Distant birds */}
      <group ref={birdsRef}>
        {[0, 1, 2].map((b) => (
          <mesh key={b} position={[0, 3.2 + b * 0.4, -15]}>
            <boxGeometry args={[0.38, 0.03, 0.06]} />
            <meshBasicMaterial color="#111111" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

interface UnifiedCard {
  id: string;
  title: string;
  tag: string;
  description: string;
  label?: string;
  buttonText?: string;
  href?: string;
}

export default function SideProjectsScene() {
  const closePainting = usePortfolioStore((s) => s.closePainting);
  const tab = usePortfolioStore((s) => s.projectTab);
  const setTab = usePortfolioStore((s) => s.setProjectTab);
  const activeCardIndex = usePortfolioStore((s) => s.activeCardIndex);
  const setActiveCardIndex = usePortfolioStore((s) => s.setActiveCardIndex);
  const setCursor = usePortfolioStore((s) => s.setCursor);

  const [arcOffset, setArcOffset] = useState(0);
  const targetOffsetRef = useRef(0);
  const dragRef = useRef({ active: false, startX: 0, startOffset: 0 });
  const [transitioning, setTransitioning] = useState(false);

  const cards: UnifiedCard[] = useMemo(() => {
    if (tab === "projects") {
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
    if (tab === "skills") {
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
  }, [tab]);

  const maxIdx = Math.max(0, cards.length - 1);

  // Smooth momentum RAF for arc rotation
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setArcOffset((prev) => {
        const next = prev + (targetOffsetRef.current - prev) * 0.12;
        return Math.abs(next - prev) < 0.0005 ? targetOffsetRef.current : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Arrow keys & wheel
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        targetOffsetRef.current = clamp(Math.round(targetOffsetRef.current) + 1, 0, maxIdx);
      } else if (e.key === "ArrowLeft") {
        targetOffsetRef.current = clamp(Math.round(targetOffsetRef.current) - 1, 0, maxIdx);
      }
    };
    const onWheel = (e: WheelEvent) => {
      targetOffsetRef.current = clamp(
        targetOffsetRef.current + (e.deltaY + e.deltaX) * 0.0022,
        0,
        maxIdx
      );
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
    };
  }, [maxIdx]);

  const handleTabSwitch = (nextTab: ProjectTab) => {
    if (nextTab === tab) return;
    soundEngine.playDialClick();
    setTransitioning(true);
    setTimeout(() => {
      setTab(nextTab);
      targetOffsetRef.current = 0;
      setArcOffset(0);
      setTransitioning(false);
    }, 260);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startOffset: targetOffsetRef.current,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    scrollState.smoothMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    targetOffsetRef.current = clamp(dragRef.current.startOffset - dx / 240, 0, maxIdx);
  };

  const onPointerUp = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    // Settle on nearest card
    targetOffsetRef.current = clamp(Math.round(targetOffsetRef.current), 0, maxIdx);
  };

  const headTurn = clamp((arcOffset - maxIdx / 2) * 0.18, -0.42, 0.42);

  return (
    <div
      className="painting-portal-enter fixed inset-0 z-[70] select-none overflow-hidden bg-[#1b2733]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <Canvas dpr={[1, 2]} camera={{ position: [0, 1.35, 3.8], fov: 46 }}>
        <color attach="background" args={["#233342"]} />
        <fog attach="fog" args={["#233342", 8, 36]} />
        <ambientLight intensity={0.62} color="#9db3c3" />
        <directionalLight position={[6, 10, 4]} intensity={1.15} color="#f0dfa4" />
        <CoatFigure headTurn={headTurn} />
        <SeaOfFog />
      </Canvas>

      {/* Top header */}
      <div className="pointer-events-none fixed left-7 right-7 top-7 flex items-start justify-between">
        <div>
          <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#f0dfa4]">
            Side Projects
          </p>
          <p className="mt-0.5 font-serif text-xl italic text-[#ece6d8]">
            &ldquo;{SITE.sideProjectsTagline}&rdquo;
          </p>
        </div>
        <button
          type="button"
          onClick={closePainting}
          aria-label="Close Side Projects scene"
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#ece6d8]/30 bg-black/40 text-lg text-[#ece6d8] backdrop-blur-sm transition-colors hover:border-[#c8321f] hover:text-[#c8321f]"
        >
          ×
        </button>
      </div>

      {/* Arc of real crisp HTML cards */}
      <div
        className="pointer-events-none fixed inset-0 flex items-center justify-center"
        style={{ perspective: "1200px" }}
        onPointerEnter={() => setCursor("DRAG", true)}
        onPointerLeave={() => setCursor(null, false)}
      >
        <div className="relative h-[320px] w-full">
          {cards.map((card, idx) => {
            const rel = idx - arcOffset;
            const angleDeg = rel * 22;
            const rad = (angleDeg * Math.PI) / 180;
            const x = Math.sin(rad) * 520;
            const z = (Math.cos(rad) - 1) * 420;
            const isHovered = activeCardIndex === idx;
            const isCentered = Math.abs(rel) < 0.45;
            const showDetails = isHovered || isCentered;
            const dimmed = activeCardIndex !== null && !isHovered;

            return (
              <div
                key={card.id}
                onPointerEnter={(e) => {
                  e.stopPropagation();
                  setActiveCardIndex(idx);
                  setCursor(null, true);
                }}
                onPointerLeave={() => setActiveCardIndex(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  targetOffsetRef.current = idx;
                  setActiveCardIndex(idx);
                }}
                className="pointer-events-auto absolute left-1/2 top-1/2 w-[min(84vw,300px)] cursor-pointer border p-6 transition-all duration-500 ease-out"
                style={{
                  transform: `translate(-50%, -50%) translate3d(${x}px, ${
                    transitioning ? 180 : isHovered ? -14 : 0
                  }px, ${isHovered ? z + 95 : z}px) rotateY(${-angleDeg * 0.72}deg)`,
                  transitionDelay: transitioning ? `${idx * 70}ms` : "0ms",
                  opacity: transitioning ? 0 : dimmed ? 0.48 : clamp(1 - Math.abs(rel) * 0.25, 0.28, 1),
                  backgroundColor: showDetails
                    ? "rgba(255, 255, 255, 0.96)"
                    : "rgba(255, 255, 255, 0.16)",
                  borderColor: showDetails
                    ? "rgba(17, 17, 17, 0.25)"
                    : "rgba(236, 230, 216, 0.35)",
                  color: showDetails ? "#111111" : "#ece6d8",
                  backdropFilter: showDetails ? "none" : "blur(8px)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-sans text-[10px] font-medium uppercase tracking-[0.2em] ${
                      showDetails ? "text-[#c8321f]" : "text-[#f0dfa4]"
                    }`}
                  >
                    {card.tag}
                  </span>
                  {card.label && (
                    <span className="border border-current/25 px-2 py-0.5 font-sans text-[9px] uppercase tracking-[0.16em]">
                      {card.label}
                    </span>
                  )}
                </div>

                <h3 className="mt-2 font-serif text-2xl font-medium leading-tight">
                  {card.title}
                </h3>

                <div
                  className="overflow-hidden transition-all duration-300"
                  style={{
                    maxHeight: showDetails ? "220px" : "0px",
                    opacity: showDetails ? 1 : 0,
                  }}
                >
                  <p className="mt-3 font-sans text-[13px] leading-relaxed text-[#2a2a2d]">
                    {card.description}
                  </p>
                  {card.href && card.buttonText && (
                    <a
                      href={card.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="mt-4 inline-block border border-[#111111] bg-[#111111] px-4 py-1.5 font-sans text-[10px] uppercase tracking-[0.18em] text-[#ece6d8] transition-colors hover:border-[#c8321f] hover:bg-[#c8321f]"
                    >
                      {card.buttonText} ↗
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category Switcher at bottom */}
      <div className="fixed bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3">
        <div
          role="tablist"
          aria-label="Portfolio categories"
          className="flex items-center gap-1 border border-[#ece6d8]/25 bg-black/40 p-1 backdrop-blur-md"
        >
          {(["projects", "skills", "certificates"] as const).map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => handleTabSwitch(t)}
                className={`px-4 py-2 font-sans text-[11px] uppercase tracking-[0.18em] transition-colors ${
                  active
                    ? "bg-[#c8321f] text-[#ece6d8]"
                    : "text-[#c0bcb2] hover:text-[#ece6d8]"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
        <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#c0bcb2]">
          Drag, scroll, or use arrow keys
        </p>
      </div>
    </div>
  );
}
