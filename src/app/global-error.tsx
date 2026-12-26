"use client";

/** Last resort when the root layout itself fails: plain HTML, no app styles guaranteed. */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en-IN">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          padding: "4rem 1.5rem",
          textAlign: "center",
          color: "#17211F",
        }}
      >
        <h1 style={{ fontSize: "1.25rem" }}>
          Divish Telemedicine is having trouble
        </h1>
        <p>Please try again in a moment.</p>
        <button
          type="button"
          onClick={reset}
          style={{ marginTop: "1rem", padding: "0.5rem 1rem" }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
