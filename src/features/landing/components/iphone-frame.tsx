import { BatteryFull, SignalHigh, Wifi } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * An iPhone 15 (393 × 852 points) drawn in CSS: titanium edge, side buttons,
 * Dynamic Island, status bar and home indicator. Everything is sized in
 * percentages and container units, so it scales with its width. The screen
 * area below the status bar is 393 × 798, the size the app's mobile
 * captures are taken at. Decorative: the caller labels what it shows.
 */
export function IPhoneFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("@container relative", className)}>
      {/* Action button, volume up and down, and the side button. */}
      <span className="absolute top-[16%] -left-[1.1%] h-[4%] w-[1.3%] rounded-l-[3px] bg-[#3b3e42]" />
      <span className="absolute top-[23%] -left-[1.1%] h-[7.5%] w-[1.3%] rounded-l-[3px] bg-[#3b3e42]" />
      <span className="absolute top-[32%] -left-[1.1%] h-[7.5%] w-[1.3%] rounded-l-[3px] bg-[#3b3e42]" />
      <span className="absolute top-[26%] -right-[1.1%] h-[11%] w-[1.3%] rounded-r-[3px] bg-[#3b3e42]" />
      <div className="relative aspect-[393/852] w-full rounded-[16%/7.4%] bg-[linear-gradient(145deg,#4a4e53,#1b1d20_45%,#33363a)] p-[2.4%] shadow-[0_40px_80px_-24px_rgb(23_33_31/0.55),inset_0_0_0_1.5px_rgb(255_255_255/0.14)]">
        <div className="relative h-full overflow-hidden rounded-[13.6%/6.3%] bg-black p-[0.6%]">
          <div className="relative h-full overflow-hidden rounded-[13.2%/6.1%] bg-surface">
            {/* Status bar: 54 of 852 points. */}
            <div className="absolute inset-x-0 top-0 z-10 flex h-[6.34%] items-center justify-between bg-surface pt-[0.8%] pr-[7%] pl-[10%] text-[3.9cqw] font-semibold tracking-tight text-ink">
              <span>9:41</span>
              <span className="flex items-center gap-[1.4cqw]">
                <SignalHigh className="size-[4.4cqw]" strokeWidth={2.5} />
                <Wifi className="size-[4.2cqw]" strokeWidth={2.5} />
                <BatteryFull className="size-[5.6cqw]" strokeWidth={2} />
              </span>
            </div>
            <span className="absolute top-[1.2%] left-1/2 z-20 h-[4.2%] w-[31%] -translate-x-1/2 rounded-full bg-black" />
            <div className="absolute inset-x-0 top-[6.34%] bottom-0 overflow-hidden">
              {children}
            </div>
            <span className="absolute bottom-[0.8%] left-1/2 z-20 h-[0.55%] w-[34%] -translate-x-1/2 rounded-full bg-ink/85" />
          </div>
        </div>
      </div>
    </div>
  );
}
