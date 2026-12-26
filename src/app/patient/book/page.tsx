import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { BookingForm } from "@/features/booking";

export const metadata: Metadata = { title: "Confirm booking" };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ doctorId?: string; slotId?: string }>;
}) {
  const { doctorId, slotId } = await searchParams;
  if (!doctorId || !slotId || !UUID.test(doctorId) || !UUID.test(slotId))
    redirect("/doctors");
  return (
    <>
      <PageHeader
        back={{ href: `/doctors/${doctorId}`, label: "Doctor profile" }}
        title="Confirm your booking"
      />
      <BookingForm doctorId={doctorId} slotId={slotId} />
    </>
  );
}
