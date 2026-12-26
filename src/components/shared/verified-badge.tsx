import { BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/** Shown only when an admin has approved the doctor's documents. */
export function VerifiedBadge({ verified }: { verified: boolean }) {
  if (!verified) return null;
  return (
    <Badge tone="success" title="Licence and documents checked by Divish">
      <BadgeCheck aria-hidden />
      Verified
    </Badge>
  );
}
