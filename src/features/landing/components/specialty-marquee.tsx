import { Sparkle } from "lucide-react";

/**
 * The specialties doctors here practise, drifting past. Decorative: the same
 * names are links in the hero, and the caption states the count.
 */
export function SpecialtyMarquee({ names }: { names: string[] }) {
  if (names.length < 3) return null;
  // Enough copies to be wider than any screen, then twice that so the loop is seamless.
  const run: string[] = [];
  while (run.length < 14) run.push(...names);
  const items = [...run, ...run];
  return (
    <section
      aria-label="Specialties"
      className="border-b border-border bg-surface py-6"
    >
      <p className="mb-4 text-center text-caption font-medium tracking-[0.14em] text-ink-tertiary uppercase">
        Consult doctors across {names.length} specialties
      </p>
      <div
        aria-hidden
        className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
      >
        <ul className="flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
          {items.map((name, i) => (
            <li
              key={`${name}-${i}`}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-canvas px-5 text-body-sm font-medium whitespace-nowrap text-ink-secondary"
            >
              <Sparkle className="size-3.5 text-chart-1" />
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
