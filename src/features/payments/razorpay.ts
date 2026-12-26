/** Loads Razorpay Checkout only on the payment page, and opens it for an order. */

interface RazorpayOptions {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill?: { email?: string; name?: string };
  theme?: { color?: string };
  handler: () => void;
  modal?: { ondismiss?: () => void; escape?: boolean };
}

interface RazorpayInstance {
  open(): void;
  on(
    event: "payment.failed",
    cb: (response: { error?: { description?: string } }) => void,
  ): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

const SRC = "https://checkout.razorpay.com/v1/checkout.js";
let loading: Promise<void> | null = null;

export function loadRazorpay(): Promise<void> {
  if (typeof window !== "undefined" && window.Razorpay)
    return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      reject(
        new Error(
          "The payment window couldn't load. Check your connection and try again.",
        ),
      );
    };
    document.head.appendChild(script);
  });
  return loading;
}

export async function openRazorpay(
  options: Omit<RazorpayOptions, "handler" | "modal">,
  events: {
    onPaid: () => void;
    onDismiss: () => void;
    onFailed: (reason: string) => void;
  },
) {
  await loadRazorpay();
  if (!window.Razorpay) throw new Error("The payment window couldn't load.");
  const instance = new window.Razorpay({
    ...options,
    handler: events.onPaid,
    modal: { ondismiss: events.onDismiss, escape: true },
  });
  instance.on("payment.failed", (r) =>
    events.onFailed(r.error?.description ?? "The payment was declined."),
  );
  instance.open();
}
