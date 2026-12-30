"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getDialFaceTexture } from "@/app/lib/textures";

interface RotaryPhone3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  ringing?: boolean;
  lifted?: boolean;
  dialSpin?: number;
  withCord?: boolean;
  onClick?: () => void;
  onPointerOver?: () => void;
  onPointerOut?: () => void;
}

export default function RotaryPhone3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  ringing = false,
  lifted = false,
  dialSpin = 0,
  withCord = true,
  onClick,
  onPointerOver,
  onPointerOut,
}: RotaryPhone3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const handsetRef = useRef<THREE.Group>(null);
  const dialRef = useRef<THREE.Group>(null);

  const dialTexture = useMemo(() => getDialFaceTexture(), []);

  const cordGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const turns = 12;
    const total = 120;
    for (let i = 0; i <= total; i++) {
      const t = i / total;
      const angle = t * turns * Math.PI * 2;
      const x = -0.58 - t * 0.65 + Math.cos(angle) * 0.045;
      const y = 0.14 - Math.sin(t * Math.PI) * 0.22 + Math.sin(angle) * 0.045;
      const z = 0.08 + t * 0.35;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 120, 0.016, 8, false);
  }, []);

  const handsetGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.66, 0.06, 0),
      new THREE.Vector3(-0.46, 0.2, 0),
      new THREE.Vector3(0, 0.28, 0),
      new THREE.Vector3(0.46, 0.2, 0),
      new THREE.Vector3(0.66, 0.06, 0),
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.085, 14, false);
  }, []);

  const fingerHoles = useMemo(() => {
    const arr: Array<[number, number]> = [];
    const startAngle = -Math.PI * 0.2;
    const step = (Math.PI * 1.48) / 9;
    for (let i = 0; i < 10; i++) {
      const a = startAngle - i * step;
      arr.push([Math.cos(a) * 0.245, Math.sin(a) * 0.245]);
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (rootRef.current) {
      if (ringing) {
        const t = state.clock.elapsedTime;
        const burst = Math.sin(t * 2.2) > -0.15 ? 1 : 0;
        rootRef.current.rotation.z =
          rotation[2] + burst * Math.sin(t * 48) * 0.055;
        rootRef.current.position.y =
          position[1] + burst * Math.abs(Math.sin(t * 24)) * 0.035;
      } else {
        rootRef.current.rotation.z = THREE.MathUtils.lerp(
          rootRef.current.rotation.z,
          rotation[2],
          dt * 10
        );
        rootRef.current.position.y = THREE.MathUtils.lerp(
          rootRef.current.position.y,
          position[1],
          dt * 10
        );
      }
    }

    if (handsetRef.current) {
      const targetY = lifted ? 1.12 : 0.62;
      const targetRotZ = lifted ? -0.22 : ringing ? Math.sin(state.clock.elapsedTime * 42) * 0.06 : 0;
      const targetX = lifted ? -0.45 : 0;
      handsetRef.current.position.y = THREE.MathUtils.lerp(
        handsetRef.current.position.y,
        targetY,
        dt * 6
      );
      handsetRef.current.position.x = THREE.MathUtils.lerp(
        handsetRef.current.position.x,
        targetX,
        dt * 6
      );
      handsetRef.current.rotation.z = THREE.MathUtils.lerp(
        handsetRef.current.rotation.z,
        targetRotZ,
        dt * 6
      );
    }

    if (dialRef.current) {
      dialRef.current.rotation.z = THREE.MathUtils.lerp(
        dialRef.current.rotation.z,
        dialSpin,
        dt * 8
      );
    }
  });

  return (
    <group
      ref={rootRef}
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
      onPointerOver={(e) => {
        if (onPointerOver) {
          e.stopPropagation();
          onPointerOver();
        }
      }}
      onPointerOut={() => {
        onPointerOut?.();
      }}
    >
      {/* Main bakelite base */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.16, 1.02]} />
        <meshStandardMaterial color="#b52a18" roughness={0.28} metalness={0.1} />
      </mesh>

      {/* Sloped upper body */}
      <mesh position={[0, 0.3, -0.06]} castShadow receiveShadow>
        <boxGeometry args={[1.04, 0.36, 0.86]} />
        <meshStandardMaterial color="#c8321f" roughness={0.25} metalness={0.08} />
      </mesh>

      {/* Angled front dial face housing */}
      <group position={[0, 0.32, 0.34]} rotation={[-0.58, 0, 0]}>
        {/* Outer brass bezel */}
        <mesh castShadow>
          <cylinderGeometry args={[0.37, 0.39, 0.05, 36]} />
          <meshStandardMaterial color="#c99a4a" roughness={0.28} metalness={0.78} />
        </mesh>

        {/* Cream number plate */}
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.34, 36]} />
          <meshStandardMaterial map={dialTexture} roughness={0.5} />
        </mesh>

        {/* Rotating clear/dark finger wheel */}
        <group ref={dialRef} position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh>
            <ringGeometry args={[0.13, 0.33, 32]} />
            <meshStandardMaterial
              color="#ece6d8"
              transparent
              opacity={0.32}
              roughness={0.18}
              metalness={0.15}
              side={THREE.DoubleSide}
            />
          </mesh>
          {fingerHoles.map(([hx, hy], idx) => (
            <mesh key={idx} position={[hx, hy, 0.008]}>
              <ringGeometry args={[0.042, 0.056, 16]} />
              <meshStandardMaterial color="#c99a4a" roughness={0.3} metalness={0.7} />
            </mesh>
          ))}
        </group>

        {/* Brass finger stop */}
        <mesh position={[0.25, 0.055, 0.21]} rotation={[0.4, -0.6, 0]}>
          <boxGeometry args={[0.04, 0.08, 0.14]} />
          <meshStandardMaterial color="#c99a4a" roughness={0.25} metalness={0.82} />
        </mesh>
      </group>

      {/* Brass cradle forks */}
      <mesh position={[-0.36, 0.56, -0.18]} castShadow>
        <boxGeometry args={[0.09, 0.18, 0.18]} />
        <meshStandardMaterial color="#c99a4a" roughness={0.26} metalness={0.8} />
      </mesh>
      <mesh position={[0.36, 0.56, -0.18]} castShadow>
        <boxGeometry args={[0.09, 0.18, 0.18]} />
        <meshStandardMaterial color="#c99a4a" roughness={0.26} metalness={0.8} />
      </mesh>

      {/* Receiver / handset */}
      <group ref={handsetRef} position={[0, 0.62, -0.18]}>
        <mesh geometry={handsetGeo} castShadow>
          <meshStandardMaterial color="#c8321f" roughness={0.24} metalness={0.08} />
        </mesh>
        {/* Left & right ear/mouth cups */}
        <mesh position={[-0.68, -0.02, 0]} rotation={[0, 0, 0.22]} castShadow>
          <cylinderGeometry args={[0.145, 0.115, 0.16, 20]} />
          <meshStandardMaterial color="#b42917" roughness={0.28} metalness={0.1} />
        </mesh>
        <mesh position={[0.68, -0.02, 0]} rotation={[0, 0, -0.22]} castShadow>
          <cylinderGeometry args={[0.145, 0.115, 0.16, 20]} />
          <meshStandardMaterial color="#b42917" roughness={0.28} metalness={0.1} />
        </mesh>
      </group>

      {/* Coiled cord */}
      {withCord && (
        <mesh geometry={cordGeo} castShadow>
          <meshStandardMaterial color="#9e2415" roughness={0.45} metalness={0.08} />
        </mesh>
      )}
    </group>
  );
}
