"use client";

import { CalendarDays, FileText, MonitorSmartphone } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { FilterTabs } from "@/components/shared/filter-tabs";
import { cn } from "@/lib/utils";

/** Real screens of the app, captured from a seeded test environment. */
const VIEWS = [
  {
    value: "patient",
    label: "For patients",
    src: "/images/product/patient-home.webp",
    alt: "The patient's home page, showing the next appointment and the consultations coming up.",
  },
  {
    value: "doctor",
    label: "For doctors",
    src: "/images/product/doctor-schedule.webp",
    alt: "The doctor's schedule, showing two weeks of open and booked times.",
  },
] as const;

type View = (typeof VIEWS)[number]["value"];

const POINTS = [
  {
    icon: CalendarDays,
    title: "Everything about a visit, on one page",
    text: "The time, the doctor, the call, the chat and the prescription stay together.",
  },
  {
    icon: FileText,
    title: "Prescriptions you can keep",
    text: "Download a signed copy, and let any pharmacy confirm it's genuine.",
  },
  {
    icon: MonitorSmartphone,
    title: "Phone or computer",
    text: "The same account works on both. There's nothing to install.",
  },
];

/** A browser window and a phone showing the app, tilting upright as they scroll in. */
export function ProductShowcase() {
  const [view, setView] = useState<View>("patient");
  return (
    <section
      aria-labelledby="showcase"
      className="relative isolate overflow-hidden bg-[linear-gradient(180deg,var(--color-canvas),var(--color-primary-tint)_55%,var(--color-canvas))] py-20"
    >
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="text-caption font-semibold tracking-[0.14em] text-primary uppercase">
              One place for your care
            </p>
            <h2
              id="showcase"
              className="mt-2 text-title-lg font-semibold tracking-tight text-ink sm:text-[2.25rem] sm:leading-[2.75rem]"
            >
              Built for the people on both sides of the call
            </h2>
          </div>
          <FilterTabs
            label="Show the app for"
            value={view}
            options={VIEWS}
            onChange={setView}
          />
        </div>

        <div className="relative mt-10 pb-10 sm:pr-10 lg:pr-16">
          <div className="scroll-tilt overflow-hidden rounded-[14px] border border-border bg-surface shadow-[0_50px_100px_-30px_rgb(14_90_82/0.45)]">
            <div className="flex h-9 items-center gap-1.5 border-b border-border bg-surface-muted px-4">
              <span className="size-2.5 rounded-full bg-[#e5786d]" />
              <span className="size-2.5 rounded-full bg-[#e9b872]" />
              <span className="size-2.5 rounded-full bg-[#7cc08a]" />
              <span className="mx-auto h-5 w-1/2 max-w-64 rounded-full bg-surface" />
            </div>
            <div className="relative aspect-[1440/900]">
              {VIEWS.map((v) => (
                <Image
                  key={v.value}
                  src={v.src}
                  alt={v.value === view ? v.alt : ""}
                  aria-hidden={v.value !== view}
                  fill
                  sizes="(min-width: 1120px) 1000px, 100vw"
                  className={cn(
                    "object-cover object-top transition-opacity duration-500",
                    v.value === view ? "opacity-100" : "opacity-0",
                  )}
                />
              ))}
            </div>
          </div>
          <div className="absolute right-0 bottom-0 hidden w-[150px] animate-bob sm:block lg:w-[210px]">
            <div className="overflow-hidden rounded-[26px] border-[6px] border-ink bg-ink shadow-[0_30px_60px_-20px_rgb(23_33_31/0.5)]">
              <div className="relative aspect-[9/17]">
                <Image
                  src="/images/product/doctor-profile-mobile.webp"
                  alt="A doctor's profile on a phone, with open times to book."
                  fill
                  sizes="210px"
                  className="object-cover object-top"
                />
              </div>
            </div>
          </div>
        </div>

        <ul className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {POINTS.map((p) => (
            <li key={p.title} className="scroll-reveal flex gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-primary shadow-float">
                <p.icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-subtitle font-semibold text-ink">
                  {p.title}
                </span>
                <span className="mt-1 block text-body-sm text-ink-secondary">
                  {p.text}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
