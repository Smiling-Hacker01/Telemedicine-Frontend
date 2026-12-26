import {
  BadgeCheck,
  CalendarCheck2,
  FileCheck2,
  Search,
  Video,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getSpecialties } from "@/features/doctor-discovery/server";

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

export default async function HomePage() {
  const specialties = (await getSpecialties()).slice(0, 10);
  return (
    <>
      <section className="border-b border-border bg-surface">
        <div className="mx-auto grid max-w-[1120px] gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:py-20">
          <div className="flex flex-col gap-6">
            <h1 className="text-display font-semibold tracking-tight text-ink sm:text-[2.5rem] sm:leading-[3rem]">
              Talk to a qualified doctor today, from wherever you are.
            </h1>
            <p className="max-w-xl text-subtitle font-normal text-ink-secondary">
              Book a video, voice or chat consultation with doctors whose
              licences we check. Pay per visit, and keep every prescription in
              one place.
            </p>
            <form
              action="/doctors"
              className="flex max-w-xl gap-2"
              role="search"
            >
              <label htmlFor="home-search" className="sr-only">
                Search doctors
              </label>
              <input
                id="home-search"
                name="query"
                type="search"
                maxLength={100}
                placeholder="Specialty, condition or doctor's name"
                className="h-12 flex-1 rounded-control border border-border-strong bg-surface px-4 text-body text-ink outline-none placeholder:text-ink-tertiary focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary"
              />
              <Button type="submit" size="lg" className="h-12">
                Search
              </Button>
            </form>
            {specialties.length ? (
              <ul
                className="flex flex-wrap gap-2"
                aria-label="Popular specialties"
              >
                {specialties.map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/doctors?specialty=${encodeURIComponent(s.name)}`}
                      className="inline-flex h-9 items-center rounded-full border border-border bg-canvas px-3.5 text-body-sm text-ink-secondary hover:border-primary hover:text-primary"
                    >
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <aside className="flex flex-col gap-4 self-center rounded-card border border-border bg-canvas p-6">
            <p className="flex items-center gap-2 text-subtitle font-semibold text-ink">
              <BadgeCheck className="size-5 text-success" aria-hidden />
              What &quot;Verified&quot; means here
            </p>
            <p className="text-body text-ink-secondary">
              A doctor gets the badge only after our team has checked their
              medical registration, degree and identity documents. You can see
              it on every profile and booking.
            </p>
            <p className="text-body-sm text-ink-tertiary">
              Not for emergencies. In an emergency call 112 or go to the nearest
              hospital.
            </p>
          </aside>
        </div>
      </section>
      <section
        className="mx-auto max-w-[1120px] px-4 py-14 sm:px-6"
        aria-labelledby="how"
      >
        <h2 id="how" className="text-title font-semibold text-ink">
          How it works
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5"
            >
              <span className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-primary-tint text-primary">
                  <s.icon className="size-[18px]" aria-hidden />
                </span>
                <span className="text-caption text-ink-tertiary">
                  Step {i + 1}
                </span>
              </span>
              <h3 className="text-subtitle font-semibold text-ink">
                {s.title}
              </h3>
              <p className="text-body-sm text-ink-secondary">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-[1120px] flex-col items-start justify-between gap-4 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-title font-semibold text-ink">
              Are you a doctor?
            </h2>
            <p className="text-body text-ink-secondary">
              Set your own hours and fee. Start consulting once your credentials
              are verified.
            </p>
          </div>
          <Button asChild variant="secondary" size="lg">
            <Link href="/sign-up?role=doctor">Join as a doctor</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
