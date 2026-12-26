import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import {
  AccountOverview,
  ChangePassword,
  TimeZoneSetting,
  TwoStepSettings,
} from "@/features/account";
import { NotificationPreferences } from "@/features/notifications";
import { requireUser } from "@/lib/session/server";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ recovery?: string }>;
}) {
  const user = await requireUser();
  const recovery = (await searchParams).recovery;
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <PageHeader title="Settings" className="mb-1" />
      <AccountOverview user={user} />
      <ChangePassword />
      <TwoStepSettings
        user={user}
        lowRecoveryCodes={recovery !== undefined ? Number(recovery) || 0 : null}
      />
      <NotificationPreferences />
      <TimeZoneSetting />
    </div>
  );
}
