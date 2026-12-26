import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session/server";

/** The link in booking emails: goes to the right page for the reader's role. */
export default async function BookingLink({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  if (user.role === "PATIENT") redirect(`/patient/appointments/${id}`);
  if (user.role === "DOCTOR") redirect(`/doctor/appointments/${id}`);
  redirect("/admin/appointments");
}
