"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import * as THREE from "three";
import {
  SCROLL_STAGES,
  clamp,
  damp,
  remapClamped,
  smoothstep,
} from "@/app/lib/motion";
import {
  getCloudTexture,
  getTunnelWallTexture,
  getWoodTexture,
} from "@/app/lib/textures";
import { TUNNEL_WALLS } from "@/app/constants/content";
import {
  scrollState,
  usePortfolioStore,
} from "@/app/stores/usePortfolioStore";

function StarField({ count = 4000 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);
  const shootingRef = useRef<THREE.Mesh>(null);
  const shootingTimer = useRef({ next: 12, active: -1, startX: -12, startY: 8 });

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color("#ece6d8"),
      new THREE.Color("#f0dfa4"),
      new THREE.Color("#9db3c3"),
      new THREE.Color("#ffffff"),
    ];

    let s = 4219;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const r = 24 + rand() * 75;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) + 4;
      pos[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 2;
      if (rand() > 0.72) {
        pos[i * 3 + 1] = -rand() * 58;
        pos[i * 3 + 2] = (rand() - 0.5) * 60;
      }

      const c = palette[Math.floor(rand() * palette.length)] ?? palette[0]!;
      const brightness = 0.45 + rand() * 0.55;
      col[i * 3] = c.r * brightness;
      col[i * 3 + 1] = c.g * brightness;
      col[i * 3 + 2] = c.b * brightness;
    }

    return { positions: pos, colors: col };
  }, [count]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (pointsRef.current) {
      pointsRef.current.rotation.y += dt * 0.008;
    }

    const st = shootingTimer.current;
    st.next -= dt;
    if (st.next <= 0 && st.active < 0) {
      st.active = 0;
      st.startX = -18 + Math.random() * 24;
      st.startY = 6 + Math.random() * 10;
      st.next = 12 + Math.random() * 8;
    }

    if (shootingRef.current) {
      if (st.active >= 0) {
        st.active += dt * 1.15;
        shootingRef.current.visible = true;
        shootingRef.current.position.set(
          st.startX + st.active * 24,
          st.startY - st.active * 9,
          -26
        );
        const mat = shootingRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(Math.min(st.active, 1) * Math.PI) * 0.85;
        if (st.active >= 1) {
          st.active = -1;
          shootingRef.current.visible = false;
        }
      }
    }
  });

  return (
    <group>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
          />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.18}
          vertexColors
          transparent
          opacity={0.88}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      <mesh ref={shootingRef} visible={false} rotation={[0, 0, -0.36]}>
        <planeGeometry args={[3.2, 0.06]} />
        <meshBasicMaterial
          color="#f0dfa4"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function CloudLayer({ count = 18 }: { count?: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const texture = useMemo(() => getCloudTexture(), []);

  const clouds = useMemo(() => {
    let s = 1337;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      x: (rand() - 0.5) * 28,
      y: -1.5 - rand() * 14,
      z: -6 - rand() * 14,
      scale: 6.5 + rand() * 7.5,
      speed: 0.08 + rand() * 0.16,
      opacity: 0.18 + rand() * 0.24,
      depth: rand(),
    }));
  }, [count]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const mx = scrollState.smoothMouseX;
    const my = scrollState.smoothMouseY;
    const p = scrollState.progress;
    const fade = 1 - smoothstep(0.32, 0.54, p);

    groupRef.current.children.forEach((child, idx) => {
      const c = clouds[idx];
      if (!c) return;
      const driftX = Math.sin(t * c.speed + idx * 1.4) * 1.4;
      const repelX = mx * (c.x > 0 ? 1.4 : -1.4) * (0.4 + c.depth * 0.6);
      const repelY = -my * 0.7 * (0.4 + c.depth * 0.6);
      child.position.x = damp(child.position.x, c.x + driftX + repelX, 3.2, dt);
      child.position.y = damp(child.position.y, c.y + repelY, 3.2, dt);

      const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.opacity = c.opacity * fade;
    });
  });

  return (
    <group ref={groupRef}>
      {clouds.map((c) => (
        <mesh key={c.id} position={[c.x, c.y, c.z]}>
          <planeGeometry args={[c.scale * 1.6, c.scale]} />
          <meshBasicMaterial
            map={texture}
            transparent
            opacity={c.opacity}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function WoodenWindow() {
  const leftSashRef = useRef<THREE.Group>(null);
  const rightSashRef = useRef<THREE.Group>(null);
  const handleRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const beamsRef = useRef<THREE.Group>(null);
  const dustRef = useRef<THREE.Points>(null);

  const woodTex = useMemo(() => getWoodTexture("#4a2d1b", "#29180d"), []);

  const dustPositions = useMemo(() => {
    const arr = new Float32Array(120 * 3);
    for (let i = 0; i < 120; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 6;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 5;
      arr[i * 3 + 2] = Math.random() * 5;
    }
    return arr;
  }, []);

  useFrame((state) => {
    const p = scrollState.progress;
    const handleT = remapClamped(p, 0.37, 0.43, 0, 1);
    const openT = smoothstep(
      SCROLL_STAGES.windowOpenStart,
      SCROLL_STAGES.windowOpenEnd,
      p
    );
    const lightIntensity = smoothstep(0.32, 0.53, p);

    if (handleRef.current) {
      handleRef.current.rotation.z = -handleT * (Math.PI * 0.55);
    }
    if (leftSashRef.current) {
      leftSashRef.current.rotation.y = -openT * 1.72;
    }
    if (rightSashRef.current) {
      rightSashRef.current.rotation.y = openT * 1.72;
    }
    if (glowRef.current) {
      const mat = glowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.25 + lightIntensity * 0.72;
    }
    if (beamsRef.current) {
      beamsRef.current.visible = openT > 0.05;
      beamsRef.current.children.forEach((child, idx) => {
        const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.opacity = openT * (0.08 + (idx % 2) * 0.04);
      });
    }
    if (dustRef.current) {
      dustRef.current.rotation.z = state.clock.elapsedTime * 0.04;
      const mat = dustRef.current.material as THREE.PointsMaterial;
      mat.opacity = openT * 0.75;
    }
  });

  const windowY = -16.5;

  return (
    <group position={[0, windowY, 0]} rotation={[Math.PI / 2, 0, 0]}>
      {/* Warm light pane behind window */}
      <mesh ref={glowRef} position={[0, 0, -0.35]}>
        <planeGeometry args={[5.4, 6.2]} />
        <meshBasicMaterial
          color="#f0dfa4"
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Outer heavy wooden frame */}
      <mesh position={[0, 3.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.9, 0.42, 0.55]} />
        <meshStandardMaterial map={woodTex} roughness={0.72} />
      </mesh>
      <mesh position={[0, -3.05, 0.14]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 0.46, 0.92]} />
        <meshStandardMaterial map={woodTex} roughness={0.68} />
      </mesh>
      <mesh position={[-2.82, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 6.2, 0.55]} />
        <meshStandardMaterial map={woodTex} roughness={0.72} />
      </mesh>
      <mesh position={[2.82, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 6.2, 0.55]} />
        <meshStandardMaterial map={woodTex} roughness={0.72} />
      </mesh>

      {/* Brass hinges */}
      {[-1.9, 1.9].map((hy) => (
        <React.Fragment key={hy}>
          <mesh position={[-2.58, hy, 0.12]}>
            <cylinderGeometry args={[0.06, 0.06, 0.34, 10]} />
            <meshStandardMaterial color="#c99a4a" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh position={[2.58, hy, 0.12]}>
            <cylinderGeometry args={[0.06, 0.06, 0.34, 10]} />
            <meshStandardMaterial color="#c99a4a" metalness={0.85} roughness={0.28} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Left hinged sash (3 panes) */}
      <group ref={leftSashRef} position={[-2.58, 0, 0.04]}>
        <group position={[1.29, 0, 0]}>
          {/* Perimeter bars */}
          <mesh position={[0, 2.74, 0]}>
            <boxGeometry args={[2.58, 0.2, 0.18]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          <mesh position={[0, -2.74, 0]}>
            <boxGeometry args={[2.58, 0.2, 0.18]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          <mesh position={[-1.19, 0, 0]}>
            <boxGeometry args={[0.2, 5.68, 0.18]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          <mesh position={[1.19, 0, 0]}>
            <boxGeometry args={[0.2, 5.68, 0.18]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          {/* Horizontal mullions for 3 panes */}
          <mesh position={[0, 0.9, 0]}>
            <boxGeometry args={[2.4, 0.11, 0.14]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.9, 0]}>
            <boxGeometry args={[2.4, 0.11, 0.14]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          {/* Reflective glass pane */}
          <mesh position={[0, 0, -0.02]}>
            <planeGeometry args={[2.3, 5.3]} />
            <meshPhysicalMaterial
              color="#9db3c3"
              transparent
              opacity={0.28}
              roughness={0.08}
              metalness={0.15}
              reflectivity={0.9}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </group>

      {/* Right hinged sash (3 panes + brass handle) */}
      <group ref={rightSashRef} position={[2.58, 0, 0.04]}>
        <group position={[-1.29, 0, 0]}>
          <mesh position={[0, 2.74, 0]}>
            <boxGeometry args={[2.58, 0.2, 0.18]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          <mesh position={[0, -2.74, 0]}>
            <boxGeometry args={[2.58, 0.2, 0.18]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          <mesh position={[-1.19, 0, 0]}>
            <boxGeometry args={[0.2, 5.68, 0.18]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          <mesh position={[1.19, 0, 0]}>
            <boxGeometry args={[0.2, 5.68, 0.18]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.9, 0]}>
            <boxGeometry args={[2.4, 0.11, 0.14]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.9, 0]}>
            <boxGeometry args={[2.4, 0.11, 0.14]} />
            <meshStandardMaterial map={woodTex} roughness={0.68} />
          </mesh>
          <mesh position={[0, 0, -0.02]}>
            <planeGeometry args={[2.3, 5.3]} />
            <meshPhysicalMaterial
              color="#9db3c3"
              transparent
              opacity={0.28}
              roughness={0.08}
              metalness={0.15}
              reflectivity={0.9}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Brass handle */}
          <group ref={handleRef} position={[-1.14, 0, 0.14]}>
            <mesh>
              <cylinderGeometry args={[0.07, 0.07, 0.08, 16]} />
              <meshStandardMaterial color="#c99a4a" metalness={0.9} roughness={0.22} />
            </mesh>
            <mesh position={[0, -0.22, 0.06]}>
              <boxGeometry args={[0.07, 0.42, 0.06]} />
              <meshStandardMaterial color="#c99a4a" metalness={0.9} roughness={0.22} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Light beams pouring upward/outward when window opens */}
      <group ref={beamsRef} visible={false}>
        <mesh position={[0, 0, 2.2]} rotation={[0.08, 0, 0]}>
          <coneGeometry args={[4.4, 5.6, 20, 1, true]} />
          <meshBasicMaterial
            color="#f0dfa4"
            transparent
            opacity={0.1}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Floating dust motes */}
      <points ref={dustRef} position={[0, 0, 0.4]}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dustPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#f0dfa4"
          size={0.08}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>
    </group>
  );
}

function WordTunnel() {
  const groupRef = useRef<THREE.Group>(null);
  const wallRefs = useRef<Array<THREE.Mesh | null>>([]);
  const wallTextures = useMemo(
    () => TUNNEL_WALLS.map((text) => getTunnelWallTexture(text)),
    []
  );

  // Thin red telephone cord running through the center of the tunnel
  const cordGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const y = -18 - t * 40;
      const swayX = Math.sin(t * Math.PI * 5) * 0.24;
      const swayZ = Math.cos(t * Math.PI * 4) * 0.18;
      pts.push(new THREE.Vector3(swayX, y, swayZ));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 120, 0.045, 10, false);
  }, []);

  useFrame(() => {
    const p = scrollState.progress;
    const twistT = remapClamped(
      p,
      SCROLL_STAGES.tunnelStart,
      SCROLL_STAGES.tunnelEnd,
      0,
      1
    );
    const speedStretch = 1 + clamp(Math.abs(scrollState.smoothVelocity) * 18, 0, 0.35);

    if (groupRef.current) {
      groupRef.current.rotation.y = twistT * (Math.PI / 2);
    }
    wallRefs.current.forEach((mesh) => {
      if (mesh) {
        mesh.scale.y = speedStretch;
      }
    });
  });

  const rings = [-24, -33, -42, -51];
  const radius = 5.4;

  return (
    <group>
      {/* Central red cord leading the eye down into Experience */}
      <mesh geometry={cordGeo}>
        <meshStandardMaterial
          color="#c8321f"
          emissive="#c8321f"
          emissiveIntensity={0.4}
          roughness={0.35}
        />
      </mesh>

      <group ref={groupRef}>
        {rings.map((ringY, rIdx) => (
          <group key={ringY} position={[0, ringY, 0]}>
            {[0, 1, 2, 3].map((side) => {
              const angle = (side * Math.PI) / 2;
              const tex = wallTextures[(rIdx + side) % wallTextures.length]!;
              return (
                <mesh
                  key={side}
                  ref={(el) => {
                    wallRefs.current[rIdx * 4 + side] = el;
                  }}
                  position={[Math.sin(angle) * radius, 0, Math.cos(angle) * radius]}
                  rotation={[0, angle + Math.PI, 0]}
                >
                  <planeGeometry args={[11.2, 2.8]} />
                  <meshBasicMaterial
                    map={tex}
                    transparent
                    opacity={0.92}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
              );
            })}
          </group>
        ))}
      </group>
    </group>
  );
}

function CameraRig() {
  const { camera } = useThree();
  const targetPos = useMemo(() => new THREE.Vector3(0, 0, 10), []);
  const targetLook = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const currentLook = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = scrollState.progress;

    // Smoothly fall from hero (0) -> window (-16.5) -> tunnel (-53.5) -> settle
    const tiltT = smoothstep(SCROLL_STAGES.tiltStart, SCROLL_STAGES.tiltEnd, p);
    const toWindowT = smoothstep(
      SCROLL_STAGES.fallToWindowStart,
      SCROLL_STAGES.fallToWindowEnd,
      p
    );
    const throughT = smoothstep(
      SCROLL_STAGES.windowPassStart,
      SCROLL_STAGES.windowPassEnd,
      p
    );
    const tunnelT = smoothstep(
      SCROLL_STAGES.tunnelStart,
      SCROLL_STAGES.tunnelEnd,
      p
    );

    const yHeroToWindow = THREE.MathUtils.lerp(0, -10.2, toWindowT);
    const yThrough = THREE.MathUtils.lerp(0, -11.8, throughT);
    const yTunnel = THREE.MathUtils.lerp(0, -34, tunnelT);

    const camY = yHeroToWindow + yThrough + yTunnel;
    const camZ = THREE.MathUtils.lerp(10, 0.01, smoothstep(0.08, 0.34, p));
    const camX = scrollState.smoothMouseX * (1 - tiltT * 0.6) * 0.45;

    targetPos.set(camX, camY, camZ);
    camera.position.x = damp(camera.position.x, targetPos.x, 5.5, dt);
    camera.position.y = damp(camera.position.y, targetPos.y, 5.5, dt);
    camera.position.z = damp(camera.position.z, targetPos.z, 5.5, dt);

    // Look tilts down 90 degrees as visitor leaves hero
    const lookY = camY - THREE.MathUtils.lerp(0, 12, tiltT);
    const lookZ = camZ - THREE.MathUtils.lerp(12, 0.02, tiltT);
    const lookX = scrollState.smoothMouseX * 0.25;

    targetLook.set(lookX, lookY, lookZ);
    currentLook.x = damp(currentLook.x, targetLook.x, 4.8, dt);
    currentLook.y = damp(currentLook.y, targetLook.y, 4.8, dt);
    currentLook.z = damp(currentLook.z, targetLook.z, 4.8, dt);

    camera.lookAt(currentLook);
  });

  return null;
}

function QualityMonitor() {
  const setQuality = usePortfolioStore((s) => s.setQuality);
  const quality = usePortfolioStore((s) => s.quality);
  const acc = useRef({ frames: 0, time: 0, checked: false });

  useFrame((_, delta) => {
    if (acc.current.checked) return;
    acc.current.frames += 1;
    acc.current.time += delta;
    if (acc.current.time >= 2.2) {
      const fps = acc.current.frames / acc.current.time;
      acc.current.checked = true;
      if (fps < 32 && quality !== "low") {
        setQuality("low");
      } else if (fps < 48 && quality === "high") {
        setQuality("medium");
      }
    }
  });

  return null;
}

function PostFX({ quality }: { quality: "high" | "medium" | "low" }) {
  const offset = useMemo(() => new THREE.Vector2(0, 0), []);

  useFrame(() => {
    const speed = Math.abs(scrollState.smoothVelocity);
    const split = clamp((speed - 0.004) * 0.14, 0, 0.0024);
    offset.set(split, split * 0.4);
  });

  if (quality === "low") return null;

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        luminanceThreshold={0.78}
        intensity={0.32}
        radius={0.62}
      />
      <Vignette offset={0.28} darkness={0.48} />
      <ChromaticAberration
        blendFunction={BlendFunction.NORMAL}
        offset={offset}
        radialModulation
        modulationOffset={0.35}
      />
    </EffectComposer>
  );
}

export default function MainJourneyCanvas() {
  const theme = usePortfolioStore((s) => s.theme);
  const quality = usePortfolioStore((s) => s.quality);
  const quickViewOpen = usePortfolioStore((s) => s.quickViewOpen);
  const activePainting = usePortfolioStore((s) => s.activePainting);
  const setWebglFailed = usePortfolioStore((s) => s.setWebglFailed);

  const bgColor = theme === "ocean" ? "#0b4a70" : "#111111";
  const isPaused = quickViewOpen || activePainting !== null;

  useEffect(() => {
    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    window.addEventListener("webglcontextlost", onLost);
    return () => window.removeEventListener("webglcontextlost", onLost);
  }, [setWebglFailed]);

  const dpr: [number, number] =
    quality === "high" ? [1, 2] : quality === "medium" ? [1, 1.5] : [1, 1];
  const starCount = quality === "high" ? 4000 : quality === "medium" ? 2400 : 1200;
  const cloudCount = quality === "high" ? 18 : quality === "medium" ? 11 : 6;

  return (
    <div
      className="fixed inset-0 z-0 transition-opacity duration-700"
      style={{
        opacity: quickViewOpen ? 0.25 : 1,
        filter: quickViewOpen ? "blur(10px)" : "none",
        pointerEvents: "none",
      }}
      aria-hidden="true"
    >
      <Canvas
        frameloop={isPaused ? "never" : "always"}
        dpr={dpr}
        camera={{ position: [0, 0, 10], fov: 50, near: 0.1, far: 160 }}
        gl={{
          antialias: quality !== "low",
          powerPreference: "high-performance",
          alpha: false,
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <color attach="background" args={[bgColor]} />
        <fog attach="fog" args={[bgColor, 18, 72]} />

        <ambientLight intensity={0.45} color="#9db3c3" />
        <directionalLight position={[8, 12, 10]} intensity={1.1} color="#f0dfa4" />
        <pointLight position={[0, -16.5, 1.5]} intensity={18} distance={22} color="#f0dfa4" />

        <StarField count={starCount} />
        <CloudLayer count={cloudCount} />
        <WoodenWindow />
        <WordTunnel />
        <CameraRig />
        <QualityMonitor />
        <PostFX quality={quality} />
      </Canvas>
    </div>
  );
}
