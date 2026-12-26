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
 * The Earth as a flat picture (NASA Blue Marble, public domain), shaded to
 * look round. `spinning` turns it slowly.
 */
export function Globe2D({
  spinning = false,
  className,
}: {
  spinning?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn("relative aspect-square rounded-full", className)}
    >
      <div className="absolute -inset-[18%] rounded-full bg-[radial-gradient(closest-side,rgb(127_184_230/0.45),transparent)]" />
      <div
        className={cn(
          "absolute inset-0 overflow-hidden rounded-full bg-[url(/textures/earth-day.webp)] bg-[length:auto_118%] bg-[position:87.7%_30%] shadow-[0_0_30px_4px_rgb(127_184_230/0.5)]",
          spinning && "animate-globe",
        )}
      >
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_34%_30%,rgb(255_255_255/0.18),transparent_30%,transparent_45%,rgb(4_18_38/0.62)_82%)]" />
        <div className="absolute inset-0 rounded-full shadow-[inset_0_0_18px_4px_rgb(160_210_255/0.55)]" />
      </div>
    </div>
  );
}

/** A dashboard's greeting: the brand colour, a spinning globe and the main actions. */
export function WelcomeBanner({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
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
        <Globe2D spinning className="hidden w-40 shrink-0 sm:block lg:w-48" />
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
