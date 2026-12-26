"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Float,
  Lightformer,
  RoundedBox,
  useTexture,
} from "@react-three/drei";
import { Suspense, useEffect, useRef, type RefObject } from "react";
import {
  AdditiveBlending,
  BackSide,
  MathUtils,
  SRGBColorSpace,
  type Group,
  type Mesh,
} from "three";

/** Brand colours, as in globals.css (three.js can't read CSS variables). */
const TEAL = "#2a9d8f";
const DEEP = "#0e5a52";
const SAFFRON = "#e9b872";
const CREAM = "#fbfaf6";

/** NASA Blue Marble (public domain), and a mask that makes the oceans shine. */
const EARTH_TEXTURES = {
  day: "/textures/earth-day.webp",
  roughness: "/textures/earth-roughness.png",
};

const EARTH_RADIUS = 1.15;
/** Turns India towards the viewer at the start (the map's 0° faces -x). */
const START_TURN = -Math.PI / 2 - MathUtils.degToRad(115);

type Vec3 = [number, number, number];
type Pointer = RefObject<{ x: number; y: number }>;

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
          <group key={i} position={[0, (side * half) / 2, 0]}>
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

/** A soft blue halo that thickens towards the rim, like an atmosphere. */
const atmosphere = {
  vertexShader: /* glsl */ `
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      vec4 world = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vView = normalize(-world.xyz);
      gl_Position = projectionMatrix * world;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 glow;
    uniform float power;
    uniform float strength;
    uniform float halo;
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      float facing = dot(vNormal, vView);
      // On the globe: brightest at its edge. Around it (back faces): brightest
      // next to the globe, fading to nothing at the outside.
      float rim = halo > 0.5
        ? pow(clamp(-facing, 0.0, 1.0), power)
        : pow(1.0 - abs(facing), power);
      gl_FragColor = vec4(glow, rim * strength);
    }
  `,
};

function Earth({ moving, onReady }: { moving: boolean; onReady: () => void }) {
  const { day, roughness } = useTexture(EARTH_TEXTURES, (t) => {
    const loaded = Array.isArray(t) ? t : [t];
    for (const texture of loaded) texture.anisotropy = 8;
  });
  day.colorSpace = SRGBColorSpace;
  const globe = useRef<Mesh>(null);

  useEffect(() => onReady(), [onReady]);
  useFrame((_, delta) => {
    if (moving && globe.current) globe.current.rotation.y += delta * 0.08;
  });

  return (
    // The Earth's axial tilt, 23.4°.
    <group rotation={[0.15, 0, MathUtils.degToRad(23.4)]}>
      <mesh ref={globe} rotation={[0, START_TURN, 0]}>
        <sphereGeometry args={[EARTH_RADIUS, 128, 128]} />
        <meshStandardMaterial
          map={day}
          roughnessMap={roughness}
          roughness={1}
          metalness={0}
          envMapIntensity={0.35}
        />
      </mesh>
      {/* Thin haze on the globe itself, brightest at the edge. */}
      <mesh>
        <sphereGeometry args={[EARTH_RADIUS * 1.002, 96, 96]} />
        <shaderMaterial
          {...atmosphere}
          uniforms={{
            glow: { value: [0.55, 0.8, 1] },
            power: { value: 3.2 },
            strength: { value: 0.75 },
            halo: { value: 0 },
          }}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
      {/* The halo around it. */}
      <mesh scale={1.18}>
        <sphereGeometry args={[EARTH_RADIUS, 96, 96]} />
        <shaderMaterial
          {...atmosphere}
          uniforms={{
            glow: { value: [0.45, 0.75, 1] },
            power: { value: 2.6 },
            strength: { value: 1.1 },
            halo: { value: 1 },
          }}
          side={BackSide}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

function Scene({
  moving,
  pointer,
  onReady,
}: {
  moving: boolean;
  pointer: Pointer;
  onReady: () => void;
}) {
  const rig = useRef<Group>(null);
  const ring = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (!rig.current) return;
    // Lean gently towards the pointer, wherever it is on the page.
    rig.current.rotation.y = MathUtils.damp(
      rig.current.rotation.y,
      pointer.current.x * 0.3,
      3,
      delta,
    );
    rig.current.rotation.x = MathUtils.damp(
      rig.current.rotation.x,
      -pointer.current.y * 0.18,
      3,
      delta,
    );
    if (moving && ring.current) ring.current.rotation.z += delta * 0.2;
  });

  const speed = moving ? 1.4 : 0;
  return (
    <group ref={rig}>
      <Float speed={speed * 0.6} rotationIntensity={0.15} floatIntensity={0.4}>
        <Earth moving={moving} onReady={onReady} />
      </Float>

      <mesh ref={ring} rotation={[1.25, 0.15, 0]}>
        <torusGeometry args={[1.8, 0.012, 16, 220]} />
        <meshStandardMaterial color={DEEP} metalness={0.6} roughness={0.3} />
      </mesh>

      <Float speed={speed} floatIntensity={1.2} rotationIntensity={1}>
        <Pill
          position={[-1.7, 0.95, 0.4]}
          rotation={[0.4, 0.2, 0.9]}
          colors={[SAFFRON, CREAM]}
        />
      </Float>
      <Float speed={speed * 0.8} floatIntensity={1} rotationIntensity={1.2}>
        <Pill
          position={[1.6, -1.05, 0.6]}
          rotation={[-0.3, 0.4, -0.7]}
          colors={[TEAL, CREAM]}
          scale={0.9}
        />
      </Float>
      <Float speed={speed * 1.1} floatIntensity={0.9} rotationIntensity={0.8}>
        <Pill
          position={[1.3, 1.45, -0.6]}
          rotation={[0.2, -0.3, 2.2]}
          colors={[DEEP, SAFFRON]}
          scale={0.75}
        />
      </Float>
      <Float speed={speed * 0.9} floatIntensity={1.1} rotationIntensity={0.6}>
        <Cross position={[-1.4, -1.2, 0.7]} scale={0.95} />
      </Float>
      <Float speed={speed} floatIntensity={1.4}>
        <mesh position={[0.15, 1.8, 0.3]}>
          <sphereGeometry args={[0.08, 32, 32]} />
          <meshPhysicalMaterial color={SAFFRON} roughness={0.2} clearcoat={1} />
        </mesh>
        <mesh position={[-0.6, -1.8, -0.4]}>
          <sphereGeometry args={[0.07, 32, 32]} />
          <meshPhysicalMaterial color={TEAL} roughness={0.2} clearcoat={1} />
        </mesh>
      </Float>
    </group>
  );
}

/**
 * The 3D hero: the Earth, turning slowly, with pills and a cross floating
 * round it. The canvas is larger than its box and has no background, so
 * nothing is cut off at an edge. It renders only while on screen, holds still
 * for reduced motion, and builds reflections from local light shapes (no
 * downloads beyond its own textures).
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
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const track = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -((e.clientY / window.innerHeight) * 2 - 1),
      };
    };
    window.addEventListener("pointermove", track, { passive: true });
    return () => window.removeEventListener("pointermove", track);
  }, []);

  return (
    <Canvas
      className={className}
      frameloop={running ? "always" : "demand"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 7.3], fov: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <ambientLight intensity={0.7} />
      {/* The sun, from the upper left, so the globe has a day side. */}
      <directionalLight position={[-4, 3, 5]} intensity={2.4} />
      <pointLight position={[4, -2, 2]} intensity={10} color={SAFFRON} />
      <Suspense fallback={null}>
        <Scene moving={moving} pointer={pointer} onReady={onReady} />
      </Suspense>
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
