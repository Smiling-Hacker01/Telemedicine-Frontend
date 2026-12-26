"use client";

import { FileDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toaster";
import { isApiError } from "@/lib/api";
import { useInvoice } from "../api";

/** Opens the GST invoice PDF once the backend has produced it. */
export function InvoiceButton({ consultationId }: { consultationId: string }) {
  const [wanted, setWanted] = useState(false);
  const invoice = useInvoice(consultationId, wanted);

  async function open() {
    setWanted(true);
    const result = invoice.data
      ? { data: invoice.data }
      : await invoice.refetch();
    if (result.data) {
      window.open(result.data.download.url, "_blank", "noopener,noreferrer");
    } else if ("error" in result && result.error) {
      toast.error(
        isApiError(result.error) &&
          result.error.errorCode === "INVOICE_NOT_READY"
          ? "The invoice is still being prepared. Try again in a minute."
          : "The invoice couldn't be opened.",
      );
    }
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={open}
      loading={wanted && invoice.isFetching}
    >
      <FileDown aria-hidden />
      Invoice
    </Button>
  );
}
