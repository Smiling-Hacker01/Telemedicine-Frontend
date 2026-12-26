import { FileDown, ShieldCheck, ShieldAlert } from "lucide-react";
import { DateTime } from "@/components/shared/date-time";
import { titledDoctor } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { pdfHref, type Prescription } from "../api";

/** A prescription exactly as the doctor wrote it. The interface never rewords medical text. */
export function PrescriptionView({
  prescription: p,
}: {
  prescription: Prescription;
}) {
  return (
    <article className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-body-sm text-ink-secondary">
            {titledDoctor(p.doctorName)} ·{" "}
            <DateTime value={p.createdAt} style="date" />
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {p.version > 1 ? (
              <Badge tone="info">Version {p.version}</Badge>
            ) : null}
            {p.signatureValid ? (
              <Badge tone="success">
                <ShieldCheck aria-hidden />
                Signature valid
              </Badge>
            ) : (
              <Badge tone="danger">
                <ShieldAlert aria-hidden />
                Signature could not be confirmed
              </Badge>
            )}
          </div>
        </div>
        <Button asChild variant="secondary" size="sm">
          <a href={pdfHref(p.id)} target="_blank" rel="noopener noreferrer">
            <FileDown aria-hidden />
            Download PDF
          </a>
        </Button>
      </div>
      {p.amendmentReason ? (
        <p className="rounded-control bg-info-tint px-3 py-2 text-body-sm text-info">
          Amended: {p.amendmentReason}
        </p>
      ) : null}
      <section>
        <h3 className="mb-1 text-body-sm font-semibold text-ink">Diagnosis</h3>
        <p className="text-body whitespace-pre-wrap text-ink">{p.diagnosis}</p>
      </section>
      <section>
        <h3 className="mb-2 text-body-sm font-semibold text-ink">Medicines</h3>
        <div className="max-md:hidden">
          <Table>
            <THead>
              <tr>
                <TH>Medicine</TH>
                <TH>Dose</TH>
                <TH>How often</TH>
                <TH>For</TH>
                <TH>Instructions</TH>
              </tr>
            </THead>
            <tbody>
              {p.medications.map((m, i) => (
                <TR key={`${m.name}-${i}`}>
                  <TD className="font-medium">{m.name}</TD>
                  <TD>{m.dosage}</TD>
                  <TD>{m.frequency}</TD>
                  <TD className="tabular">{m.durationDays} days</TD>
                  <TD className="text-ink-secondary">
                    {m.instructions ?? "—"}
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        </div>
        <ul className="flex flex-col gap-2 md:hidden">
          {p.medications.map((m, i) => (
            <li
              key={`${m.name}-${i}`}
              className="rounded-control border border-border p-3"
            >
              <p className="font-medium text-ink">{m.name}</p>
              <p className="text-body-sm text-ink-secondary">
                {m.dosage} · {m.frequency} · {m.durationDays} days
              </p>
              {m.instructions ? (
                <p className="mt-1 text-body-sm text-ink-secondary">
                  {m.instructions}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
      {p.advice ? (
        <section>
          <h3 className="mb-1 text-body-sm font-semibold text-ink">Advice</h3>
          <p className="text-body whitespace-pre-wrap text-ink">{p.advice}</p>
        </section>
      ) : null}
    </article>
  );
}
