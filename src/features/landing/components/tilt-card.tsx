"use client";

import { useReducedMotion } from "motion/react";
import { useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A card that leans towards a mouse pointer in 3D, with a soft highlight where
 * the pointer is. Touch, pens and reduced motion get a still card.
 */
export function TiltCard({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const card = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  function lean(e: PointerEvent<HTMLDivElement>) {
    const el = card.current;
    if (!el || reduceMotion || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-y * 7).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(x * 9).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(1)}%`);
  }

  function rest() {
    const el = card.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  }

  return (
    <div
      ref={card}
      onPointerMove={lean}
      onPointerLeave={rest}
      className={cn(
        "group/tilt relative transition-transform duration-300 ease-(--ease-standard) will-change-transform",
        className,
      )}
      style={{
        transform:
          "perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))",
      }}
    >
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/tilt:opacity-100"
        style={{
          background:
            "radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgb(255 255 255 / 0.28), transparent 50%)",
        }}
      />
    </div>
  );
}
