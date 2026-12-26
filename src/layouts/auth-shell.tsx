import { BadgeCheck, FileCheck2, LockKeyhole } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Backdrop, Globe2D } from "@/components/shared/decor";
import { Logo } from "@/components/shared/logo";

const POINTS = [
  {
    icon: BadgeCheck,
    text: "Doctors show a verified badge only after their licence and documents are checked.",
  },
  {
    icon: FileCheck2,
    text: "Every prescription is signed and can be checked online by any pharmacy.",
  },
  {
    icon: LockKeyhole,
    text: "Your session stays in secure cookies; payments go through the payment provider.",
  },
];

/** The frame for sign-in, sign-up and recovery pages. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="relative isolate hidden flex-col justify-between overflow-hidden bg-primary p-12 text-white lg:flex">
        <Backdrop tone="brand" />
        <Link href="/" className="w-fit rounded-control">
          <Logo inverted />
        </Link>
        <div aria-hidden className="relative mx-auto my-6 w-full max-w-[300px]">
          <Globe2D spinning className="mx-auto w-52" />
          <span className="absolute top-2 -left-2 flex animate-bob items-center gap-2 rounded-xl bg-surface/90 px-3 py-2 text-caption font-medium text-ink shadow-overlay backdrop-blur">
            <BadgeCheck className="size-4 text-success" />
            Verified doctor
          </span>
          <span className="absolute -right-2 bottom-4 flex animate-bob items-center gap-2 rounded-xl bg-surface/90 px-3 py-2 text-caption font-medium text-ink shadow-overlay backdrop-blur [animation-delay:-3s]">
            <FileCheck2 className="size-4 text-warning" />
            Signed prescription
          </span>
        </div>
        <div className="flex max-w-md flex-col gap-8">
          <p className="text-title-lg font-semibold">
            Consult a qualified doctor without the waiting room.
          </p>
          <ul className="flex flex-col gap-5">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3 text-body text-white/90">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/12">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-caption font-normal text-white/75">
          For emergencies, call 112 or go to the nearest hospital.
        </p>
      </aside>
      <div className="relative isolate flex flex-col overflow-hidden">
        <Backdrop />
        <header className="flex h-16 items-center px-5 lg:hidden">
          <Link href="/" className="rounded-control">
            <Logo />
          </Link>
        </header>
        <main
          id="main"
          className="flex flex-1 items-start justify-center px-5 pt-6 pb-12 sm:items-center sm:py-12"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

/** One auth page: its heading and its form. */
export function AuthPage({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full max-w-md flex-col gap-6 sm:rounded-[20px] sm:border sm:border-border sm:bg-surface sm:p-8 sm:shadow-overlay">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-title-lg font-semibold text-ink">{title}</h1>
        {description ? (
          <p className="text-body text-ink-secondary">{description}</p>
        ) : null}
      </div>
      {children}
    </div>
  );
}
