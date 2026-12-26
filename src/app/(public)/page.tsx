import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck2,
  Check,
  FileCheck2,
  IndianRupee,
  Search,
  ShieldCheck,
  Video,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DoctorCard } from "@/features/doctor-discovery";
import {
  getSpecialties,
  searchDoctors,
} from "@/features/doctor-discovery/server";
import {
  HeroVisual,
  ProductShowcase,
  SpecialtyMarquee,
  TiltCard,
} from "@/features/landing";

const STEPS = [
  {
    icon: Search,
    title: "Choose a doctor",
    text: "Filter by specialty, fee, rating and the day you're free. Verified doctors carry a badge.",
  },
  {
    icon: CalendarCheck2,
    title: "Book and pay",
    text: "Pick an open time and pay securely. Move it up to twice, or cancel for a full refund.",
  },
  {
    icon: Video,
    title: "Consult online",
    text: "Join by video, voice or chat from your browser. Share reports in the consultation.",
  },
  {
    icon: FileCheck2,
    title: "Get your prescription",
    text: "A digitally signed prescription you can download, and any pharmacy can check.",
  },
];

const DOCTOR_POINTS = [
  "Set your own weekly hours and consultation fee",
  "Patients book your open times; no back-and-forth",
  "See what you've earned and when it's paid out",
];

/** The best-rated verified doctors, or none if the search is unavailable. */
async function topDoctors() {
  try {
    const page = await searchDoctors({ sortBy: "rating_desc" });
    return page.items.filter((d) => d.isVerified).slice(0, 3);
  } catch {
    return [];
  }
}

function Eyebrow({ children }: { children: string }) {
  return (
    <p className="text-caption font-semibold tracking-[0.14em] text-primary uppercase">
      {children}
    </p>
  );
}

const H2 =
  "mt-2 text-title-lg font-semibold tracking-tight text-ink sm:text-[2.25rem] sm:leading-[2.75rem]";

export default async function HomePage() {
  const [specialties, doctors] = await Promise.all([
    getSpecialties(),
    topDoctors(),
  ]);
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-border bg-canvas">
        <div aria-hidden className="absolute inset-0 -z-10">
          <div className="absolute -top-56 -left-48 size-[720px] animate-drift rounded-full bg-[radial-gradient(closest-side,var(--color-primary-tint),transparent)]" />
          <div className="absolute top-0 -right-56 size-[640px] animate-drift rounded-full bg-[radial-gradient(closest-side,rgb(246_227_194/0.75),transparent)] [animation-delay:-6s]" />
          <div className="absolute inset-0 bg-[radial-gradient(rgb(14_90_82/0.12)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)] bg-[size:22px_22px]" />
        </div>
        <div className="mx-auto grid max-w-[1120px] grid-cols-1 items-center gap-10 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-16 lg:pb-24">
          <div className="flex min-w-0 flex-col gap-6">
            <p className="inline-flex w-fit animate-rise items-center gap-2 rounded-full border border-primary/15 bg-surface/80 py-1.5 pr-4 pl-2 text-body-sm font-medium text-ink-secondary shadow-float backdrop-blur">
              <span className="relative flex size-5 items-center justify-center">
                <span className="absolute inset-0 animate-pulse-ring rounded-full bg-success/40" />
                <ShieldCheck
                  className="relative size-4 text-success"
                  aria-hidden
                />
              </span>
              Doctors whose licences we check
            </p>
            <h1 className="animate-rise text-[2.25rem] leading-[2.65rem] font-semibold tracking-tight text-ink [animation-delay:80ms] sm:text-[3rem] sm:leading-[3.4rem] lg:text-[3.5rem] lg:leading-[3.9rem]">
              Talk to a qualified doctor today,{" "}
              <span className="bg-[linear-gradient(100deg,var(--color-primary),#1f8a7c)] bg-clip-text text-transparent">
                from wherever you are.
              </span>
            </h1>
            <p className="max-w-xl animate-rise text-subtitle font-normal text-ink-secondary [animation-delay:160ms] sm:text-[1.125rem] sm:leading-[1.75rem]">
              Book a video, voice or chat consultation with doctors whose
              licences we check. Pay per visit, and keep every prescription in
              one place.
            </p>
            <form
              action="/doctors"
              className="flex max-w-xl animate-rise gap-2 rounded-[14px] border border-border bg-surface p-2 shadow-overlay [animation-delay:240ms]"
              role="search"
            >
              <label htmlFor="home-search" className="sr-only">
                Search doctors
              </label>
              <span className="flex min-w-0 flex-1 items-center gap-2 pl-2">
                <Search
                  className="size-5 shrink-0 text-ink-tertiary"
                  aria-hidden
                />
                <input
                  id="home-search"
                  name="query"
                  type="search"
                  maxLength={100}
                  placeholder="Specialty, condition or doctor's name"
                  className="h-11 w-full min-w-0 bg-transparent text-body text-ink outline-none placeholder:text-ink-tertiary"
                />
              </span>
              <Button type="submit" size="lg" className="h-11">
                Search
              </Button>
            </form>
            {specialties.length ? (
              <ul
                className="flex animate-rise flex-wrap gap-2 [animation-delay:320ms]"
                aria-label="Popular specialties"
              >
                {specialties.slice(0, 8).map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/doctors?specialty=${encodeURIComponent(s.name)}`}
                      className="inline-flex h-9 items-center rounded-full border border-border bg-surface/80 px-3.5 text-body-sm text-ink-secondary backdrop-blur transition-colors hover:border-primary hover:text-primary"
                    >
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <HeroVisual />
        </div>
      </section>

      <SpecialtyMarquee names={specialties.map((s) => s.name)} />

      {/* How it works */}
      <section
        className="mx-auto max-w-[1120px] px-4 py-20 sm:px-6"
        aria-labelledby="how"
      >
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow>How it works</Eyebrow>
          <h2 id="how" className={H2}>
            From search to prescription in four steps
          </h2>
        </div>
        <ol className="relative mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <span
            aria-hidden
            className="absolute top-[52px] right-[12%] left-[12%] hidden h-px bg-[linear-gradient(90deg,transparent,var(--color-chart-1),transparent)] lg:block"
          />
          {STEPS.map((s, i) => (
            <li key={s.title} className="scroll-reveal">
              <TiltCard className="h-full rounded-[18px]">
                <div className="relative flex h-full flex-col gap-3 overflow-hidden rounded-[18px] border border-border bg-surface p-6 shadow-float">
                  <span
                    aria-hidden
                    className="absolute -top-3 right-3 text-[4.5rem] leading-none font-semibold text-primary-tint"
                  >
                    {i + 1}
                  </span>
                  <span className="relative flex size-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#2a9d8f,var(--color-primary))] text-on-primary shadow-[0_12px_24px_-10px_rgb(14_90_82/0.7)]">
                    <s.icon className="size-[22px]" aria-hidden />
                  </span>
                  <p className="relative mt-2 text-caption text-ink-tertiary">
                    Step {i + 1}
                  </p>
                  <h3 className="relative text-subtitle font-semibold text-ink">
                    {s.title}
                  </h3>
                  <p className="relative text-body-sm text-ink-secondary">
                    {s.text}
                  </p>
                </div>
              </TiltCard>
            </li>
          ))}
        </ol>
      </section>

      <ProductShowcase />

      {/* Top doctors, from the live directory */}
      {doctors.length ? (
        <section
          className="mx-auto max-w-[1120px] px-4 py-20 sm:px-6"
          aria-labelledby="top-doctors"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Highest rated</Eyebrow>
              <h2 id="top-doctors" className={H2}>
                Doctors patients rate highly
              </h2>
            </div>
            <Link
              href="/doctors"
              className="inline-flex items-center gap-1.5 text-body font-medium text-primary hover:underline"
            >
              See all doctors
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="scroll-reveal mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {doctors.map((d) => (
              <DoctorCard key={d.id} doctor={d} />
            ))}
          </ul>
        </section>
      ) : null}

      {/* Why trust it */}
      <section
        className="border-y border-border bg-surface"
        aria-labelledby="trust"
      >
        <div className="mx-auto max-w-[1120px] px-4 py-20 sm:px-6">
          <div className="max-w-2xl">
            <Eyebrow>Why people trust it</Eyebrow>
            <h2 id="trust" className={H2}>
              Care you can check, not just take on faith
            </h2>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <TiltCard className="scroll-reveal rounded-[20px] md:col-span-2">
              <div className="relative isolate flex h-full min-h-64 flex-col justify-end gap-3 overflow-hidden rounded-[20px] bg-primary p-7 text-on-primary max-sm:pt-44">
                <div
                  aria-hidden
                  className="absolute -top-10 -right-10 -z-10 flex size-64 items-center justify-center max-sm:-top-14 max-sm:-right-14"
                >
                  <span className="absolute inset-6 rounded-full border border-white/15" />
                  <span className="absolute inset-14 rounded-full border border-white/20" />
                  <span className="absolute inset-20 animate-pulse-ring rounded-full bg-white/10" />
                  <span className="relative flex size-20 items-center justify-center rounded-full bg-[linear-gradient(135deg,#9fe0d4,#2a9d8f)] shadow-[0_20px_40px_-10px_rgb(0_0_0/0.4)]">
                    <BadgeCheck className="size-10 text-white" />
                  </span>
                </div>
                <h3 className="text-title font-semibold">
                  &quot;Verified&quot; means checked
                </h3>
                <p className="max-w-lg text-body text-white/90">
                  A doctor gets the badge only after our team has checked their
                  medical registration, degree and identity documents. You can
                  see it on every profile and booking.
                </p>
              </div>
            </TiltCard>
            <TiltCard className="scroll-reveal rounded-[20px]">
              <div className="flex h-full flex-col gap-3 rounded-[20px] border border-border bg-canvas p-7">
                <span className="flex size-11 items-center justify-center rounded-xl bg-warning-tint text-warning">
                  <FileCheck2 className="size-5" aria-hidden />
                </span>
                <h3 className="text-subtitle font-semibold text-ink">
                  Prescriptions anyone can check
                </h3>
                <p className="text-body-sm text-ink-secondary">
                  Every prescription is digitally signed, so a pharmacy can
                  confirm it&apos;s genuine.
                </p>
                <Link
                  href="/prescriptions/check"
                  className="mt-auto inline-flex items-center gap-1.5 text-body-sm font-medium text-primary hover:underline"
                >
                  Check a prescription
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            </TiltCard>
            <TiltCard className="scroll-reveal rounded-[20px]">
              <div className="flex h-full flex-col gap-3 rounded-[20px] border border-border bg-canvas p-7">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary-tint text-primary">
                  <IndianRupee className="size-5" aria-hidden />
                </span>
                <h3 className="text-subtitle font-semibold text-ink">
                  Pay per visit
                </h3>
                <p className="text-body-sm text-ink-secondary">
                  No subscription. You see the fee before you book, and you can
                  cancel for a full refund.
                </p>
              </div>
            </TiltCard>
            <TiltCard className="scroll-reveal rounded-[20px]">
              <div className="flex h-full flex-col gap-3 rounded-[20px] border border-border bg-canvas p-7">
                <span className="flex size-11 items-center justify-center rounded-xl bg-info-tint text-info">
                  <Video className="size-5" aria-hidden />
                </span>
                <h3 className="text-subtitle font-semibold text-ink">
                  Video, voice or chat
                </h3>
                <p className="text-body-sm text-ink-secondary">
                  Join from your browser on a phone or computer, and share
                  reports during the consultation.
                </p>
              </div>
            </TiltCard>
            <TiltCard className="scroll-reveal rounded-[20px]">
              <Link
                href="/doctors"
                className="group flex h-full flex-col justify-between gap-6 rounded-[20px] bg-[linear-gradient(135deg,var(--color-primary-tint),#f6e3c2)] p-7"
              >
                <span className="text-title font-semibold text-ink">
                  Find a doctor for today
                </span>
                <span className="inline-flex items-center gap-2 text-body font-medium text-primary">
                  Browse the directory
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-1"
                    aria-hidden
                  />
                </span>
              </Link>
            </TiltCard>
          </div>
        </div>
      </section>

      {/* For doctors */}
      <section className="px-4 py-20 sm:px-6" aria-labelledby="for-doctors">
        <div className="relative isolate mx-auto grid max-w-[1120px] grid-cols-1 items-center gap-10 overflow-hidden rounded-[28px] bg-primary px-6 py-12 sm:px-12 lg:grid-cols-[1fr_1.15fr] lg:py-16">
          <div aria-hidden className="absolute inset-0 -z-10">
            <div className="absolute -bottom-40 -left-32 size-[28rem] animate-drift rounded-full bg-[radial-gradient(closest-side,rgb(42_157_143/0.55),transparent)]" />
            <div className="absolute -top-32 right-0 size-[24rem] animate-drift rounded-full bg-[radial-gradient(closest-side,rgb(233_184_114/0.3),transparent)] [animation-delay:-8s]" />
            <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] bg-[size:20px_20px]" />
          </div>
          <div className="flex min-w-0 flex-col gap-5 text-on-primary">
            <p className="text-caption font-semibold tracking-[0.14em] text-primary-tint uppercase">
              For doctors
            </p>
            <h2
              id="for-doctors"
              className="text-title-lg font-semibold tracking-tight sm:text-[2.25rem] sm:leading-[2.75rem]"
            >
              Consult online, on your own schedule
            </h2>
            <ul className="flex flex-col gap-3">
              {DOCTOR_POINTS.map((p) => (
                <li key={p} className="flex items-start gap-3 text-body">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                    <Check className="size-3.5" aria-hidden />
                  </span>
                  <span className="text-white/90">{p}</span>
                </li>
              ))}
            </ul>
            <p className="text-body-sm text-white/80">
              You can start consulting once your credentials are verified.
            </p>
            <Button
              asChild
              size="lg"
              className="w-fit bg-surface text-primary hover:bg-primary-tint"
            >
              <Link href="/sign-up?role=doctor">
                Join as a doctor
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
          <div
            aria-hidden
            className="relative mx-auto w-full max-w-[560px] [perspective:1400px]"
          >
            <div className="absolute inset-x-8 top-6 -bottom-4 [transform:rotateY(-14deg)_rotateX(6deg)_translateZ(-60px)] rounded-[16px] bg-white/10" />
            <div className="[transform:rotateY(-14deg)_rotateX(6deg)] overflow-hidden rounded-[16px] border border-white/20 bg-surface shadow-[0_40px_80px_-20px_rgb(0_0_0/0.45)] transition-transform duration-700 ease-(--ease-standard) hover:[transform:rotateY(-4deg)_rotateX(2deg)]">
              <div className="relative aspect-[1440/900]">
                <Image
                  src="/images/product/doctor-schedule.webp"
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className="object-cover object-top"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Last call */}
      <section className="px-4 pb-20 text-center sm:px-6">
        <h2 className="mx-auto max-w-2xl text-title-lg font-semibold tracking-tight text-ink sm:text-[2.25rem] sm:leading-[2.75rem]">
          Ready to talk to a doctor?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-body text-ink-secondary">
          Choose a doctor, pick an open time, and consult from home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/doctors">
              Find a doctor
              <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href="/sign-up">Create an account</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
