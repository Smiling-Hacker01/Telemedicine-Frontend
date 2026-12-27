import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PaymentsList } from "@/features/admin-operations";
import { visit } from "../utils/navigation";
import { renderApp } from "../utils/render";
import { API, http, ok, problem, startMockServer } from "../utils/server";

vi.mock("next/navigation", () => import("../utils/navigation"));

const server = startMockServer();

/** Where the money is, as the API works it out for the record. */
const funds = (
  available: string,
  { returned = "0.00", refunding = "0.00", disputed = "0.00" } = {},
) => ({ returned, refunding, disputed, available });

const payment = (over: Record<string, unknown> = {}) => ({
  paymentId: "pay-1",
  consultationId: "c-1",
  bookingReference: "DVT-20261226-AW74B5H2",
  consultationStatus: "SCHEDULED",
  scheduledStartTime: "2026-12-27T04:30:00.000Z",
  createdAt: "2026-12-26T14:25:00.000Z",
  updatedAt: "2026-12-26T14:25:36.000Z",
  paidAt: "2026-12-26T14:25:36.000Z",
  amount: "750.00",
  refundedAmount: "0.00",
  currency: "INR",
  provider: "mock",
  transactionId: "sandbox_txn_1",
  failureReason: null,
  invoiceNumber: null,
  patientId: "p-1",
  doctor: { id: "d-1", name: "Dr. Vaidya Sharma" },
  status: "SUCCESS",
  refunds: [],
  disputes: [],
  funds: funds("750.00"),
  ...over,
});

const page = (items: unknown[]) =>
  ok(items, { page: 1, limit: 20, total: items.length, totalPages: 1 });

async function openRefund(events: ReturnType<typeof renderApp>["events"]) {
  // The table and the phone list both render here (CSS hides one in a browser).
  const [actions] = await screen.findAllByRole("button", {
    name: /Actions for DVT-20261226-AW74B5H2/,
  });
  await events.click(actions!);
  await events.click(await screen.findByRole("menuitem", { name: "Refund" }));
  return screen.findByRole("dialog");
}

describe("admin refund", () => {
  beforeEach(() => visit("/admin/payments"));

  it("sends a partial refund once, with an idempotency key, and shows it in progress", async () => {
    let listed = [payment()];
    const sent: { body: unknown; key: string | null }[] = [];
    server.use(
      http.get(`${API}/admin/payments`, () => page(listed)),
      http.post(`${API}/admin/payments/pay-1/refund`, async ({ request }) => {
        sent.push({
          body: await request.json(),
          key: request.headers.get("idempotency-key"),
        });
        listed = [
          payment({
            refunds: [
              {
                id: "r-1",
                paymentId: "pay-1",
                amount: "100.00",
                cause: "ADMIN",
                reason: "x",
                status: "PENDING",
                createdAt: "2026-12-26T15:00:00.000Z",
                settledAt: null,
                failureReason: null,
                providerRefundId: "mock_r1",
                requestedById: "a-1",
              },
            ],
            funds: funds("650.00", { refunding: "100.00" }),
          }),
        ];
        return ok({ refund: { id: "r-1" } }, undefined);
      }),
    );
    const { events } = renderApp(<PaymentsList />);
    const dialog = await openRefund(events);

    await events.type(within(dialog).getByLabelText(/Amount/), "100");
    await events.type(
      within(dialog).getByLabelText("Reason"),
      "Call dropped for ten minutes.",
    );
    await events.click(within(dialog).getByRole("button", { name: /^Refund/ }));

    expect(await screen.findByText(/Refund started/)).toBeInTheDocument();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.body).toEqual({
      amount: 100,
      reason: "Call dropped for ten minutes.",
    });
    expect(sent[0]?.key).toMatch(/^[0-9a-f-]{36}$/);
    expect(
      await screen.findAllByText("₹100 refund in progress"),
    ).not.toHaveLength(0);
  });

  it("refuses more than the API says is left", async () => {
    const post = vi.fn();
    server.use(
      http.get(`${API}/admin/payments`, () =>
        page([
          payment({
            refundedAmount: "100.00",
            refunds: [{ amount: "150.00", status: "PENDING" }],
            funds: funds("500.00", { returned: "100.00", refunding: "150.00" }),
          }),
        ]),
      ),
      http.post(`${API}/admin/payments/pay-1/refund`, post),
    );
    const { events } = renderApp(<PaymentsList />);
    const dialog = await openRefund(events);
    expect(within(dialog).getByText(/₹500 left to refund/)).toBeInTheDocument();

    await events.type(within(dialog).getByLabelText(/Amount/), "500.01");
    await events.type(
      within(dialog).getByLabelText("Reason"),
      "Too much on purpose.",
    );
    await events.click(within(dialog).getByRole("button", { name: /^Refund/ }));

    expect(
      await within(dialog).findByText("At most ₹500 is left to refund."),
    ).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("counts an open dispute in what is left, and shows the held amount", async () => {
    server.use(
      http.get(`${API}/admin/payments`, () =>
        page([payment({ funds: funds("550.00", { disputed: "200.00" }) })]),
      ),
    );
    const { events } = renderApp(<PaymentsList />);
    expect(
      await screen.findAllByText("₹200 held by a dispute"),
    ).not.toHaveLength(0);
    const dialog = await openRefund(events);
    expect(within(dialog).getByText(/₹550 left to refund/)).toBeInTheDocument();
  });

  it("requires a reason of at least 10 characters", async () => {
    server.use(http.get(`${API}/admin/payments`, () => page([payment()])));
    const { events } = renderApp(<PaymentsList />);
    const dialog = await openRefund(events);
    await events.type(within(dialog).getByLabelText("Reason"), "short");
    await events.click(within(dialog).getByRole("button", { name: /^Refund/ }));
    expect(
      await within(dialog).findByText("At least 10 characters."),
    ).toBeInTheDocument();
  });

  it("shows the API's reason when it refuses (an open dispute)", async () => {
    server.use(
      http.get(`${API}/admin/payments`, () => page([payment()])),
      http.post(`${API}/admin/payments/pay-1/refund`, () =>
        problem(
          409,
          "PAYMENT_NOT_REFUNDABLE",
          "The rest of this payment is under dispute; wait for the bank's decision",
        ),
      ),
    );
    const { events } = renderApp(<PaymentsList />);
    const dialog = await openRefund(events);
    await events.type(
      within(dialog).getByLabelText("Reason"),
      "Patient asked for a refund.",
    );
    await events.click(within(dialog).getByRole("button", { name: /^Refund/ }));
    expect(
      await within(dialog).findByText(/under dispute/),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("dialog")).toBeInTheDocument());
  });

  it("offers no refund for a payment that was never completed", async () => {
    server.use(
      http.get(`${API}/admin/payments`, () =>
        page([payment({ status: "FAILED", paidAt: null })]),
      ),
    );
    renderApp(<PaymentsList />);
    expect(
      await screen.findAllByText("DVT-20261226-AW74B5H2"),
    ).not.toHaveLength(0);
    expect(screen.queryByRole("button", { name: /Actions for/ })).toBeNull();
  });
});
