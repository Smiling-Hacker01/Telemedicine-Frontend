import type { Metadata } from "next";
import {
  DoctorResults,
  parseFilters,
  SearchFiltersBar,
} from "@/features/doctor-discovery";
import {
  getSpecialties,
  searchDoctors,
} from "@/features/doctor-discovery/server";

export const metadata: Metadata = {
  title: "Find a doctor",
  description:
    "Search verified doctors by specialty, fee, rating and availability.",
};

export default async function DoctorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseFilters(await searchParams);
  const [result, specialties] = await Promise.all([
    searchDoctors(filters),
    getSpecialties(),
  ]);
  return (
    <div className="mx-auto flex max-w-[1120px] flex-col gap-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-lg font-semibold text-ink">Find a doctor</h1>
        <p className="text-body text-ink-secondary">
          Consult online by video, voice or chat.
        </p>
      </div>
      <SearchFiltersBar
        key={JSON.stringify(filters)}
        filters={filters}
        specialties={specialties}
      />
      <DoctorResults result={result} filters={filters} />
    </div>
  );
}
