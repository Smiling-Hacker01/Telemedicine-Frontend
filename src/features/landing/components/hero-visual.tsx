"use client";

import { BadgeCheck, FileCheck2, Video, type LucideIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import {
  Component,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

// three.js is large: load it only here, after the page is interactive.
const HeroScene = dynamic(
  () => import("./hero-scene").then((m) => m.HeroScene),
  { ssr: false },
);

/** If WebGL fails mid-way, keep the static orb rather than an error. */
class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

function canUseWebGl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function FloatingCard({
  icon: Icon,
  title,
  text,
  tone,
  className,
  delay,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  tone: "primary" | "success" | "warm";
  className: string;
  delay: number;
}) {
  const style = { animationDelay: `${delay}ms` } satisfies CSSProperties;
  return (
    <div className={cn("absolute animate-rise", className)} style={style}>
      <div
        className="flex animate-bob items-center gap-3 rounded-2xl border border-white/70 bg-surface/85 p-2.5 pr-4 shadow-overlay backdrop-blur-md sm:p-3 sm:pr-5"
        style={{ animationDelay: `${delay * 2}ms` }}
      >
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl sm:size-10",
            tone === "primary" && "bg-primary-tint text-primary",
            tone === "success" && "bg-success-tint text-success",
            tone === "warm" && "bg-warning-tint text-warning",
          )}
        >
          <Icon className="size-[18px]" />
        </span>
        <span className="flex flex-col">
          <span className="text-body-sm font-semibold text-ink">{title}</span>
          <span className="text-caption text-ink-secondary">{text}</span>
        </span>
      </div>
    </div>
  );
}

/**
 * The hero's picture: a static orb straight away, the 3D scene fading in over
 * it once three.js has loaded, and three cards naming what the service does.
 * Decorative throughout; the same facts are in the text beside it.
 */
export function HeroVisual() {
  const box = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const [webGl, setWebGl] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setWebGl(canUseWebGl());
    const el = box.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(Boolean(entry?.isIntersecting)),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={box}
      aria-hidden
      className="relative mx-auto aspect-square w-full max-w-[340px] sm:max-w-[460px] lg:max-w-[540px]"
    >
      <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,rgb(127_184_230/0.4),transparent)]" />
      {/* A still picture of the Earth, the same size as the 3D one, shown
          until it is ready and kept if WebGL is unavailable. */}
      <div
        className={cn(
          "absolute inset-[20.5%] rounded-full bg-[url(/textures/earth-day.webp)] bg-[length:auto_118%] bg-[position:87.7%_30%] shadow-[0_0_40px_6px_rgb(127_184_230/0.45)] transition-opacity duration-700",
          ready && "opacity-0",
        )}
      >
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_34%_30%,transparent_35%,rgb(4_18_38/0.6)_80%)]" />
      </div>
      {webGl ? (
        <SceneBoundary>
          <HeroScene
            running={onScreen && !reduceMotion}
            moving={!reduceMotion}
            onReady={() => setReady(true)}
            className={cn(
              // Larger than the box and see-through: nothing is cut off at
              // an edge, and the page shows through around it.
              "pointer-events-none !absolute -inset-[18%] !h-auto !w-auto transition-opacity duration-1000",
              ready ? "opacity-100" : "opacity-0",
            )}
          />
        </SceneBoundary>
      ) : null}
      <FloatingCard
        icon={Video}
        title="Video, voice or chat"
        text="From your browser"
        tone="primary"
        className="top-[6%] left-0"
        delay={500}
      />
      <FloatingCard
        icon={BadgeCheck}
        title="Verified doctor"
        text="Licence checked"
        tone="success"
        className="top-[44%] right-0"
        delay={750}
      />
      <FloatingCard
        icon={FileCheck2}
        title="Signed prescription"
        text="Anyone can check it"
        tone="warm"
        className="bottom-[4%] left-[4%]"
        delay={1000}
      />
    </div>
  );
}
