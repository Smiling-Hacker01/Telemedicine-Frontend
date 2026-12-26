"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Float,
  Lightformer,
  MeshDistortMaterial,
  RoundedBox,
} from "@react-three/drei";
import { useRef } from "react";
import { MathUtils, type Group, type Mesh } from "three";

/** Brand colours, as in globals.css (three.js can't read CSS variables). */
const TEAL = "#2a9d8f";
const DEEP = "#0e5a52";
const SAFFRON = "#e9b872";
const CREAM = "#fbfaf6";

type Vec3 = [number, number, number];

/** A two-tone capsule, the shape of a pill. */
function Pill({
  position,
  rotation,
  colors,
  scale = 1,
}: {
  position: Vec3;
  rotation: Vec3;
  colors: [string, string];
  scale?: number;
}) {
  const r = 0.15;
  const half = 0.2;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {colors.map((color, i) => {
        const side = i === 0 ? 1 : -1;
        return (
          <group key={color} position={[0, (side * half) / 2, 0]}>
            <mesh>
              <cylinderGeometry args={[r, r, half, 32]} />
              <meshPhysicalMaterial
                color={color}
                roughness={0.25}
                clearcoat={1}
                clearcoatRoughness={0.15}
              />
            </mesh>
            <mesh position={[0, (side * half) / 2, 0]}>
              <sphereGeometry
                args={[
                  r,
                  32,
                  16,
                  0,
                  Math.PI * 2,
                  side > 0 ? 0 : Math.PI / 2,
                  Math.PI / 2,
                ]}
              />
              <meshPhysicalMaterial
                color={color}
                roughness={0.25}
                clearcoat={1}
                clearcoatRoughness={0.15}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/** The medical cross: two rounded bars. */
function Cross({ position, scale = 1 }: { position: Vec3; scale?: number }) {
  return (
    <group position={position} scale={scale} rotation={[0.3, -0.5, 0.15]}>
      {[0, Math.PI / 2].map((z) => (
        <RoundedBox
          key={z}
          args={[0.62, 0.2, 0.2]}
          radius={0.07}
          smoothness={4}
          rotation={[0, 0, z]}
        >
          <meshPhysicalMaterial
            color={CREAM}
            roughness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.1}
          />
        </RoundedBox>
      ))}
    </group>
  );
}

function Scene({ moving }: { moving: boolean }) {
  const rig = useRef<Group>(null);
  const ring = useRef<Mesh>(null);

  useFrame((state, delta) => {
    if (!rig.current || !ring.current) return;
    // Lean gently towards the pointer.
    rig.current.rotation.y = MathUtils.damp(
      rig.current.rotation.y,
      state.pointer.x * 0.35,
      3,
      delta,
    );
    rig.current.rotation.x = MathUtils.damp(
      rig.current.rotation.x,
      -state.pointer.y * 0.2,
      3,
      delta,
    );
    if (moving) ring.current.rotation.z += delta * 0.25;
  });

  const speed = moving ? 1.4 : 0;
  return (
    <group ref={rig}>
      <Float speed={speed} rotationIntensity={0.4} floatIntensity={0.6}>
        <mesh>
          <sphereGeometry args={[1.12, 128, 128]} />
          <MeshDistortMaterial
            color={TEAL}
            roughness={0.12}
            metalness={0.15}
            distort={0.3}
            speed={moving ? 1.6 : 0}
          />
        </mesh>
      </Float>

      <mesh ref={ring} rotation={[1.2, 0.2, 0]}>
        <torusGeometry args={[1.75, 0.014, 16, 200]} />
        <meshStandardMaterial color={DEEP} metalness={0.6} roughness={0.3} />
      </mesh>

      <Float speed={speed} floatIntensity={1.2} rotationIntensity={1}>
        <Pill
          position={[-1.75, 0.95, 0.4]}
          rotation={[0.4, 0.2, 0.9]}
          colors={[SAFFRON, CREAM]}
        />
      </Float>
      <Float speed={speed * 0.8} floatIntensity={1} rotationIntensity={1.2}>
        <Pill
          position={[1.65, -1.05, 0.6]}
          rotation={[-0.3, 0.4, -0.7]}
          colors={[TEAL, CREAM]}
          scale={0.9}
        />
      </Float>
      <Float speed={speed * 1.1} floatIntensity={0.9} rotationIntensity={0.8}>
        <Pill
          position={[1.35, 1.45, -0.6]}
          rotation={[0.2, -0.3, 2.2]}
          colors={[DEEP, SAFFRON]}
          scale={0.75}
        />
      </Float>
      <Float speed={speed * 0.9} floatIntensity={1.1} rotationIntensity={0.6}>
        <Cross position={[-1.45, -1.2, 0.7]} scale={0.95} />
      </Float>
      <Float speed={speed} floatIntensity={1.4}>
        <mesh position={[0.1, 1.75, 0.3]}>
          <sphereGeometry args={[0.09, 32, 32]} />
          <meshPhysicalMaterial color={SAFFRON} roughness={0.2} clearcoat={1} />
        </mesh>
        <mesh position={[-0.6, -1.75, -0.4]}>
          <sphereGeometry args={[0.07, 32, 32]} />
          <meshPhysicalMaterial color={TEAL} roughness={0.2} clearcoat={1} />
        </mesh>
      </Float>
    </group>
  );
}

/**
 * The 3D hero: a glossy orb with pills and a cross floating round it. It
 * renders only while on screen, holds still for people who asked for reduced
 * motion, and builds its reflections from local light shapes (no downloads).
 */
export function HeroScene({
  running,
  moving,
  onReady,
  className,
}: {
  /** Animate frames (off when scrolled away or the tab is hidden). */
  running: boolean;
  /** Let things drift and spin (off for reduced motion). */
  moving: boolean;
  onReady: () => void;
  className?: string;
}) {
  return (
    <Canvas
      className={className}
      frameloop={running ? "always" : "demand"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 5.4], fov: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      onCreated={() => onReady()}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <pointLight position={[-4, -2, 2]} intensity={18} color={SAFFRON} />
      <Scene moving={moving} />
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer
            form="circle"
            intensity={4}
            rotation-x={Math.PI / 2}
            position={[0, 5, -9]}
            scale={2}
          />
          <Lightformer
            form="circle"
            intensity={2}
            rotation-y={Math.PI / 2}
            position={[-5, 1, -1]}
            scale={2}
          />
          <Lightformer
            form="ring"
            color={SAFFRON}
            intensity={6}
            rotation-y={-Math.PI / 2}
            position={[10, 1, 0]}
            scale={8}
          />
        </group>
      </Environment>
    </Canvas>
  );
}
