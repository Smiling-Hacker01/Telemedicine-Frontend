import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Decorative pieces shared by the home page, page headers, banners and the
 * sign-in frame. All are hidden from assistive technology and still under
 * reduced motion (the global rule in globals.css).
 */

/** Soft colour and a dot grid behind a section. Its parent needs `relative isolate overflow-hidden`. */
export function Backdrop({
  tone = "light",
  className,
}: {
  tone?: "light" | "brand";
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 overflow-hidden",
        className,
      )}
    >
      {tone === "light" ? (
        <>
          {/* Gradients rather than blurred shapes: as soft, far cheaper to draw. */}
          <div className="absolute inset-0 bg-[radial-gradient(45%_90%_at_0%_0%,var(--color-primary-tint),transparent_70%),radial-gradient(40%_90%_at_100%_100%,rgb(246_227_194/0.7),transparent_70%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(rgb(14_90_82/0.1)_1px,transparent_1px)] [mask-image:linear-gradient(to_right,transparent,black_45%,black)] bg-[size:20px_20px]" />
        </>
      ) : (
        <>
          <div className="absolute -bottom-40 -left-32 size-[28rem] animate-drift rounded-full bg-[radial-gradient(closest-side,rgb(42_157_143/0.55),transparent)]" />
          <div className="absolute -top-32 right-0 size-[24rem] animate-drift rounded-full bg-[radial-gradient(closest-side,rgb(233_184_114/0.3),transparent)] [animation-delay:-8s]" />
          <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] bg-[size:20px_20px]" />
        </>
      )}
    </div>
  );
}

/**
 * A care emblem: one icon in a glass disc with a heartbeat line through it,
 * and smaller icons circling on a dashed ring (they stay upright as it
 * turns). For the brand-coloured panels; still under reduced motion.
 */
export function CareOrbit({
  icon: Icon,
  satellites,
  className,
}: {
  icon: LucideIcon;
  /** Up to six, spaced evenly round the ring. */
  satellites: readonly LucideIcon[];
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn("@container relative aspect-square", className)}
    >
      <div className="absolute inset-[6%] rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.14),transparent)]" />
      <div className="absolute inset-[12%] animate-orbit rounded-full border border-dashed border-white/25" />
      <div className="absolute inset-[27%] rounded-full border border-white/15" />

      <div className="absolute inset-0 animate-orbit">
        {satellites.map((Sat, i) => {
          const angle = (360 / satellites.length) * i;
          return (
            <div
              key={i}
              className="absolute top-1/2 left-1/2"
              style={{
                transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-38cqw) rotate(-${angle}deg)`,
              }}
            >
              <span className="flex size-[17cqw] animate-orbit items-center justify-center rounded-[28%] bg-white text-primary shadow-[0_8px_20px_-6px_rgb(0_0_0/0.35)] [animation-direction:reverse]">
                <Sat className="size-[8.5cqw]" strokeWidth={1.75} />
              </span>
            </div>
          );
        })}
      </div>

      <div className="absolute inset-[30%] flex items-center justify-center rounded-full bg-white/12 ring-1 ring-white/25 backdrop-blur-sm">
        <span className="absolute inset-0 animate-pulse-ring rounded-full border border-white/40" />
        <span className="absolute inset-0 animate-pulse-ring rounded-full border border-white/30 [animation-delay:-1.4s]" />
        <span className="relative flex size-[60%] items-center justify-center rounded-full bg-white text-primary shadow-[0_10px_30px_-8px_rgb(0_0_0/0.4)]">
          <Icon className="size-[48%]" strokeWidth={1.75} />
        </span>
      </div>

      <svg
        viewBox="0 0 200 40"
        className="absolute top-1/2 left-[4%] w-[92%] -translate-y-1/2 overflow-visible"
        fill="none"
      >
        <path
          d="M0 20 H62 L70 8 L78 32 L84 20 H116 L124 4 L132 36 L138 20 H200"
          pathLength={100}
          className="animate-ecg [mask-image:linear-gradient(to_right,transparent,black_20%,black_80%,transparent)] stroke-white/55 [stroke-width:1.5] [stroke-dasharray:100] [stroke-linecap:round] [stroke-linejoin:round]"
        />
      </svg>
    </div>
  );
}

/** A dashboard's greeting: the brand colour, a care emblem and the main actions. */
export function WelcomeBanner({
  eyebrow,
  title,
  description,
  actions,
  emblem,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** The emblem's centre icon and the icons circling it. */
  emblem: { icon: LucideIcon; satellites: readonly LucideIcon[] };
  className?: string;
}) {
  return (
    <section
      className={cn(
        "relative isolate overflow-hidden rounded-[24px] bg-primary px-6 py-8 text-on-primary sm:px-10 sm:py-10",
        className,
      )}
    >
      <Backdrop tone="brand" />
      <div className="flex items-center justify-between gap-8">
        <div className="flex min-w-0 flex-col gap-3">
          {eyebrow ? (
            <p className="text-caption font-semibold tracking-[0.14em] text-primary-tint uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="text-[1.75rem] leading-[2.25rem] font-semibold tracking-tight sm:text-[2.25rem] sm:leading-[2.75rem]">
            {title}
          </h1>
          {description ? (
            <p className="max-w-xl text-body text-white/85">{description}</p>
          ) : null}
          {actions ? (
            <div className="mt-2 flex flex-wrap gap-2">{actions}</div>
          ) : null}
        </div>
        <CareOrbit
          icon={emblem.icon}
          satellites={emblem.satellites}
          className="-my-6 hidden w-48 shrink-0 sm:block lg:w-56"
        />
      </div>
    </section>
  );
}

/** A wash of colour at the top of every portal page, behind the content. */
export function PageGlow() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(55%_70%_at_10%_0%,var(--color-primary-tint),transparent_70%),radial-gradient(40%_60%_at_95%_0%,rgb(246_227_194/0.55),transparent_70%)]"
    />
  );
}
