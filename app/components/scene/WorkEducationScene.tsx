"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import {
  CALL_DEMO_SCRIPT,
  TIMELINE_STOPS,
} from "@/app/constants/content";
import { clamp, damp } from "@/app/lib/motion";
import { getWoodTexture } from "@/app/lib/textures";
import { soundEngine } from "@/app/lib/audio";
import {
  scrollState,
  usePortfolioStore,
} from "@/app/stores/usePortfolioStore";
import RotaryPhone3D from "./RotaryPhone3D";

// World positions of the 8 timeline stops along a gentle dreamlike path
const STOP_POINTS = [
  new THREE.Vector3(2.8, 1.35, -7),
  new THREE.Vector3(-3.0, 1.5, -14),
  new THREE.Vector3(3.1, 1.6, -21),
  new THREE.Vector3(-2.9, 1.45, -28),
  new THREE.Vector3(3.0, 1.55, -35),
  new THREE.Vector3(-3.0, 1.5, -42),
  new THREE.Vector3(2.7, 1.45, -49),
  new THREE.Vector3(-0.2, 1.15, -56),
];

function TimeOfDayRig() {
  const { scene } = useThree();
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const starsRef = useRef<THREE.Points>(null);

  const dawnSky = useMemo(() => new THREE.Color("#2b2633"), []);
  const daySky = useMemo(() => new THREE.Color("#6b8ba4"), []);
  const goldenSky = useMemo(() => new THREE.Color("#8a5436"), []);
  const nightSky = useMemo(() => new THREE.Color("#10131c"), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  const dawnLight = useMemo(() => new THREE.Color("#f0dfa4"), []);
  const dayLight = useMemo(() => new THREE.Color("#fff7e8"), []);
  const goldenLight = useMemo(() => new THREE.Color("#e89b52"), []);
  const nightLight = useMemo(() => new THREE.Color("#8aa6c7"), []);
  const tmpLight = useMemo(() => new THREE.Color(), []);

  const starPositions = useMemo(() => {
    const arr = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 90;
      arr[i * 3 + 1] = 6 + Math.random() * 28;
      arr[i * 3 + 2] = -Math.random() * 90 + 10;
    }
    return arr;
  }, []);

  useFrame(() => {
    const p = clamp(scrollState.workProgress, 0, 1);

    if (p < 0.33) {
      const t = p / 0.33;
      tmpColor.lerpColors(dawnSky, daySky, t);
      tmpLight.lerpColors(dawnLight, dayLight, t);
    } else if (p < 0.66) {
      const t = (p - 0.33) / 0.33;
      tmpColor.lerpColors(daySky, goldenSky, t);
      tmpLight.lerpColors(dayLight, goldenLight, t);
    } else {
      const t = (p - 0.66) / 0.34;
      tmpColor.lerpColors(goldenSky, nightSky, t);
      tmpLight.lerpColors(goldenLight, nightLight, t);
    }

    if (scene.background instanceof THREE.Color) {
      scene.background.copy(tmpColor);
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(tmpColor);
    }
    if (dirLightRef.current) {
      dirLightRef.current.color.copy(tmpLight);
      dirLightRef.current.intensity = p > 0.72 ? 0.65 : 1.25;
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = p > 0.72 ? 0.32 : 0.65;
    }
    if (starsRef.current) {
      const mat = starsRef.current.material as THREE.PointsMaterial;
      mat.opacity = clamp((p - 0.62) / 0.25, 0, 0.9);
    }
  });

  return (
    <>
      <hemisphereLight ref={hemiLightRef} args={["#f0dfa4", "#2a2320", 0.55]} />
      <directionalLight
        ref={dirLightRef}
        position={[14, 18, 8]}
        intensity={1.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <points ref={starsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#ece6d8" size={0.18} transparent opacity={0} />
      </points>
    </>
  );
}

function DreamPlain({
  onGiantPhoneClick,
  dialSpin,
}: {
  onGiantPhoneClick: () => void;
  dialSpin: number;
}) {
  const tableWood = useMemo(() => getWoodTexture("#472e1e", "#2b1b10"), []);
  const doorWood = useMemo(() => getWoodTexture("#3e281b", "#22140b"), []);
  const setCursor = usePortfolioStore((s) => s.setCursor);
  const openContact = usePortfolioStore((s) => s.openContact);

  const pulseRef = useRef<THREE.Mesh>(null);
  const cordCurve = useMemo(() => {
    const start = new THREE.Vector3(-0.7, 1.85, -1.6);
    const pts = [start, ...STOP_POINTS.map((p) => new THREE.Vector3(p.x * 0.42, p.y - 0.55, p.z))];
    return new THREE.CatmullRomCurve3(pts);
  }, []);

  const cordGeo = useMemo(
    () => new THREE.TubeGeometry(cordCurve, 180, 0.032, 8, false),
    [cordCurve]
  );

  // Subtle floating dust in sunlight
  const dustPositions = useMemo(() => {
    const arr = new Float32Array(220 * 3);
    for (let i = 0; i < 220; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 18;
      arr[i * 3 + 1] = 0.5 + Math.random() * 5;
      arr[i * 3 + 2] = -Math.random() * 62;
    }
    return arr;
  }, []);

  useFrame((state) => {
    // Draw cord progressively with scroll
    const p = clamp(scrollState.workProgress, 0, 1);
    const totalIndices = cordGeo.index ? cordGeo.index.count : 0;
    if (totalIndices > 0) {
      const drawn = Math.max(60, Math.floor(totalIndices * clamp(p * 1.08 + 0.08, 0.08, 1)));
      cordGeo.setDrawRange(0, drawn);
    }

    // Pulse of light traveling ahead of the visitor like a voice on the line
    if (pulseRef.current) {
      const ahead = (p + 0.06 + (state.clock.elapsedTime * 0.07) % 0.16) % 1;
      cordCurve.getPointAt(ahead, pulseRef.current.position);
    }
  });

  const endStop = STOP_POINTS[STOP_POINTS.length - 1]!;

  return (
    <group>
      {/* Dreamlike ground plain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -28]} receiveShadow>
        <planeGeometry args={[140, 160]} />
        <meshStandardMaterial color="#2a2623" roughness={0.95} />
      </mesh>

      {/* Long wooden table running toward horizon */}
      <mesh position={[0, 0.9, -28]} receiveShadow castShadow>
        <boxGeometry args={[2.9, 0.16, 62]} />
        <meshStandardMaterial map={tableWood} roughness={0.78} />
      </mesh>
      {/* Table legs */}
      {[-2, -16, -32, -48, -56].map((z) => (
        <React.Fragment key={z}>
          <mesh position={[-1.2, 0.45, z]} castShadow>
            <boxGeometry args={[0.16, 0.9, 0.16]} />
            <meshStandardMaterial map={tableWood} roughness={0.85} />
          </mesh>
          <mesh position={[1.2, 0.45, z]} castShadow>
            <boxGeometry args={[0.16, 0.9, 0.16]} />
            <meshStandardMaterial map={tableWood} roughness={0.85} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Giant red rotary telephone at the start, receiver off hook */}
      <RotaryPhone3D
        position={[-0.1, 0.98, -1.8]}
        scale={1.42}
        lifted
        dialSpin={dialSpin}
        onClick={onGiantPhoneClick}
        onPointerOver={() => setCursor("CALL", true)}
        onPointerOut={() => setCursor(null, false)}
      />

      {/* Lone open wooden door in the distance */}
      <group position={[6.8, 0, -18]} rotation={[0, -0.42, 0]}>
        <mesh position={[-0.85, 1.85, 0]} castShadow>
          <boxGeometry args={[0.18, 3.7, 0.22]} />
          <meshStandardMaterial map={doorWood} roughness={0.75} />
        </mesh>
        <mesh position={[0.85, 1.85, 0]} castShadow>
          <boxGeometry args={[0.18, 3.7, 0.22]} />
          <meshStandardMaterial map={doorWood} roughness={0.75} />
        </mesh>
        <mesh position={[0, 3.65, 0]} castShadow>
          <boxGeometry args={[1.9, 0.22, 0.22]} />
          <meshStandardMaterial map={doorWood} roughness={0.75} />
        </mesh>
        {/* Swung open door leaf */}
        <group position={[-0.78, 1.82, 0]} rotation={[0, -1.15, 0]}>
          <mesh position={[0.75, 0, 0]} castShadow>
            <boxGeometry args={[1.5, 3.55, 0.12]} />
            <meshStandardMaterial map={doorWood} roughness={0.72} />
          </mesh>
        </group>
      </group>

      {/* Tall ladder leaning on nothing */}
      <group position={[-7.2, 0, -25]} rotation={[0.18, 0.35, -0.14]}>
        <mesh position={[-0.42, 4.2, 0]} castShadow>
          <boxGeometry args={[0.1, 8.6, 0.1]} />
          <meshStandardMaterial map={doorWood} roughness={0.8} />
        </mesh>
        <mesh position={[0.42, 4.2, 0]} castShadow>
          <boxGeometry args={[0.1, 8.6, 0.1]} />
          <meshStandardMaterial map={doorWood} roughness={0.8} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[0, 0.7 + i * 0.65, 0]}>
            <boxGeometry args={[0.88, 0.06, 0.06]} />
            <meshStandardMaterial map={doorWood} roughness={0.8} />
          </mesh>
        ))}
      </group>

      {/* Low cliffs far away */}
      <mesh position={[-22, 3, -62]}>
        <coneGeometry args={[16, 10, 6]} />
        <meshStandardMaterial color="#23201f" roughness={0.95} />
      </mesh>
      <mesh position={[24, 3.8, -68]}>
        <coneGeometry args={[20, 12, 7]} />
        <meshStandardMaterial color="#1f1e22" roughness={0.95} />
      </mesh>

      {/* Glowing white timeline cord */}
      <mesh geometry={cordGeo}>
        <meshStandardMaterial
          color="#ece6d8"
          emissive="#ece6d8"
          emissiveIntensity={0.65}
          roughness={0.3}
        />
      </mesh>

      {/* Traveling voice pulse along the cord */}
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.14, 14, 14]} />
        <meshBasicMaterial color="#c8321f" />
      </mesh>

      {/* Dust motes */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dustPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#f0dfa4"
          size={0.08}
          transparent
          opacity={0.45}
          depthWrite={false}
        />
      </points>

      {/* 8 Timeline stops with wireframe cubes */}
      {TIMELINE_STOPS.map((stop, idx) => {
        const pt = STOP_POINTS[idx]!;
        const isLast = idx === TIMELINE_STOPS.length - 1;
        return (
          <StopNode
            key={stop.id}
            index={idx}
            position={[pt.x, pt.y, pt.z]}
            stop={stop}
            isLast={isLast}
            onPickup={() => openContact()}
          />
        );
      })}

      {/* Ending small ringing red phone at "Next: ?" */}
      <group position={[endStop.x, 0.98, endStop.z]}>
        <RotaryPhone3D
          scale={0.68}
          ringing
          withCord={false}
          onClick={() => openContact()}
          onPointerOver={() => setCursor("CALL", true)}
          onPointerOut={() => setCursor(null, false)}
        />
      </group>
    </group>
  );
}

function StopNode({
  index,
  position,
  stop,
  isLast,
  onPickup,
}: {
  index: number;
  position: [number, number, number];
  stop: (typeof TIMELINE_STOPS)[number];
  isLast: boolean;
  onPickup: () => void;
}) {
  const cubeRef = useRef<THREE.Mesh>(null);
  const activeStop = usePortfolioStore((s) => s.workStopIndex);
  const isNear = Math.abs(activeStop - index) <= 1;
  const isCurrent = activeStop === index;

  useFrame((_, delta) => {
    if (!cubeRef.current) return;
    cubeRef.current.rotation.y += delta * (isCurrent ? 0.85 : 0.25);
    cubeRef.current.rotation.x += delta * 0.15;
    const s = isCurrent ? 1.18 : 0.72;
    cubeRef.current.scale.lerp(new THREE.Vector3(s, s, s), delta * 6);
  });

  return (
    <group position={position}>
      {!isLast && (
        <mesh ref={cubeRef}>
          <boxGeometry args={[0.72, 0.72, 0.72]} />
          <meshBasicMaterial
            color={isCurrent ? "#c8321f" : "#ece6d8"}
            wireframe
            transparent
            opacity={isNear ? 0.85 : 0.35}
          />
        </mesh>
      )}

      {isNear && (
        <Html
          position={[isLast ? 0 : stop.side === "right" ? 0.95 : -0.95, isLast ? 1.45 : 0.15, 0]}
          center={isLast}
          distanceFactor={10}
          style={{
            pointerEvents: isLast ? "auto" : "none",
            transition: "opacity 0.5s ease, transform 0.5s ease",
            opacity: isCurrent ? 1 : 0.42,
            transform: isCurrent ? "translateY(0)" : "translateY(6px)",
          }}
        >
          <div
            className={`w-[240px] select-none ${
              stop.side === "left" && !isLast ? "text-right" : isLast ? "text-center" : "text-left"
            }`}
          >
            <div className="font-sans text-[11px] uppercase tracking-[0.2em] text-[#c99a4a]">
              {stop.year}
            </div>
            <div className="mt-0.5 font-serif text-xl font-medium leading-tight text-[#ece6d8]">
              {stop.title}
            </div>
            <div className="mt-1 font-sans text-xs leading-snug text-[#c0bcb2]">
              {stop.subtitle}
            </div>
            {isLast && (
              <button
                type="button"
                onClick={onPickup}
                className="mt-3 rounded-full border border-[#c8321f] bg-[#c8321f] px-4 py-1.5 font-sans text-[11px] uppercase tracking-[0.2em] text-[#ece6d8] shadow-lg transition-transform hover:scale-105"
              >
                Pick up?
              </button>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}

function TimelineCamera() {
  const { camera } = useThree();
  const setWorkStopIndex = usePortfolioStore((s) => s.setWorkStopIndex);
  const lastStopRef = useRef(-1);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    scrollState.workProgress = damp(
      scrollState.workProgress,
      scrollState.targetWorkProgress,
      5.2,
      dt
    );
    const p = clamp(scrollState.workProgress, 0, 1);

    const stopIdx = clamp(
      Math.round(p * (TIMELINE_STOPS.length - 1)),
      0,
      TIMELINE_STOPS.length - 1
    );
    if (stopIdx !== lastStopRef.current) {
      lastStopRef.current = stopIdx;
      setWorkStopIndex(stopIdx);
    }

    const camZ = THREE.MathUtils.lerp(4.2, -50.2, p);
    const camX = Math.sin(p * Math.PI * 3) * 0.9 + scrollState.smoothMouseX * 0.45;
    const camY = 2.65 + scrollState.smoothMouseY * 0.25;

    camera.position.x = damp(camera.position.x, camX, 4.5, dt);
    camera.position.y = damp(camera.position.y, camY, 4.5, dt);
    camera.position.z = damp(camera.position.z, camZ, 4.5, dt);
    camera.lookAt(camX * 0.2, 1.35, camZ - 8.5);
  });

  return null;
}

export default function WorkEducationScene() {
  const closePainting = usePortfolioStore((s) => s.closePainting);
  const workStopIndex = usePortfolioStore((s) => s.workStopIndex);
  const callDemoActive = usePortfolioStore((s) => s.callDemoActive);
  const setCallDemoActive = usePortfolioStore((s) => s.setCallDemoActive);

  const [dialSpin, setDialSpin] = useState(0);
  const [scriptIdx, setScriptIdx] = useState(0);

  useEffect(() => {
    scrollState.workProgress = 0;
    scrollState.targetWorkProgress = 0;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      scrollState.targetWorkProgress = clamp(
        scrollState.targetWorkProgress + e.deltaY * 0.00055,
        0,
        1
      );
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        const next = clamp(workStopIndex + 1, 0, TIMELINE_STOPS.length - 1);
        scrollState.targetWorkProgress = next / (TIMELINE_STOPS.length - 1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        const prev = clamp(workStopIndex - 1, 0, TIMELINE_STOPS.length - 1);
        scrollState.targetWorkProgress = prev / (TIMELINE_STOPS.length - 1);
      }
    };

    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? touchY;
      const dy = touchY - y;
      touchY = y;
      scrollState.targetWorkProgress = clamp(
        scrollState.targetWorkProgress + dy * 0.0014,
        0,
        1
      );
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [workStopIndex]);

  // Call demo typed conversation timer
  useEffect(() => {
    if (!callDemoActive) return;
    const t = setTimeout(() => {
      if (scriptIdx < CALL_DEMO_SCRIPT.length - 1) {
        setScriptIdx((i) => i + 1);
      }
    }, 2600);
    return () => clearTimeout(t);
  }, [callDemoActive, scriptIdx]);

  const handleGiantPhoneClick = () => {
    soundEngine.playDialClick();
    setDialSpin((s) => s + Math.PI * 1.4);
    setScriptIdx(0);
    setCallDemoActive(true);
  };

  const jumpToStop = (idx: number) => {
    soundEngine.playDialClick();
    scrollState.targetWorkProgress = idx / (TIMELINE_STOPS.length - 1);
  };

  const currentLine = CALL_DEMO_SCRIPT[scriptIdx];

  return (
    <div className="painting-portal-enter fixed inset-0 z-[70] bg-[#1a181c]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 2.65, 4.2], fov: 48 }}
      >
        <color attach="background" args={["#2b2633"]} />
        <fog attach="fog" args={["#2b2633", 12, 68]} />
        <TimeOfDayRig />
        <DreamPlain onGiantPhoneClick={handleGiantPhoneClick} dialSpin={dialSpin} />
        <TimelineCamera />
      </Canvas>

      {/* Top controls */}
      <div className="pointer-events-none fixed left-7 right-7 top-7 flex items-center justify-between">
        <div>
          <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#c99a4a]">
            Work &amp; Education
          </p>
          <p className="font-serif text-xl text-[#ece6d8]">The cord timeline</p>
        </div>
        <button
          type="button"
          onClick={closePainting}
          aria-label="Close Work and Education scene"
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#ece6d8]/30 bg-black/40 text-lg text-[#ece6d8] backdrop-blur-sm transition-colors hover:border-[#c8321f] hover:text-[#c8321f]"
        >
          ×
        </button>
      </div>

      {/* Right side vertical 8-stop progress line */}
      <nav
        aria-label="Timeline stops"
        className="fixed right-7 top-1/2 flex -translate-y-1/2 flex-col items-end gap-3.5"
      >
        {TIMELINE_STOPS.map((stop, idx) => {
          const active = workStopIndex === idx;
          return (
            <button
              key={stop.id}
              type="button"
              onClick={() => jumpToStop(idx)}
              className="group flex items-center gap-2.5 text-right"
            >
              <span
                className={`hidden font-sans text-[10px] uppercase tracking-[0.16em] transition-opacity sm:inline ${
                  active
                    ? "text-[#ece6d8] opacity-100"
                    : "text-[#c0bcb2] opacity-0 group-hover:opacity-80"
                }`}
              >
                {stop.year}
              </span>
              <span
                className={`block rounded-full transition-all ${
                  active
                    ? "h-2.5 w-2.5 bg-[#c8321f]"
                    : "h-1.5 w-1.5 bg-[#ece6d8]/45 group-hover:bg-[#ece6d8]"
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Hint at bottom */}
      {!callDemoActive && (
        <div className="pointer-events-none fixed bottom-7 left-1/2 -translate-x-1/2 text-center font-sans text-[10px] uppercase tracking-[0.22em] text-[#c0bcb2]">
          Scroll to travel · Click the red phone for a demo
        </div>
      )}

      {/* Scripted call demo subtitles */}
      {callDemoActive && currentLine && (
        <div
          className="fixed bottom-8 left-1/2 w-[min(92vw,540px)] -translate-x-1/2 border border-[#ece6d8]/25 bg-black/75 p-5 backdrop-blur-md"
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
            {currentLine.speaker}
          </p>
          <p className="mt-1 font-serif text-lg leading-snug text-[#ece6d8]">
            {currentLine.text}
          </p>
        </div>
      )}
    </div>
  );
}
