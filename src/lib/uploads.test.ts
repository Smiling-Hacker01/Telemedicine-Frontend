import { describe, expect, it } from "vitest";
import {
  API,
  APP,
  http,
  HttpResponse,
  ok,
  startMockServer,
} from "../../tests/utils/server";
import { ApiError } from "@/lib/api";
import { uploadFile } from "./uploads";

const server = startMockServer();

const STORAGE =
  "https://acc.r2.cloudflarestorage.com/divish-files/consultation-attachment/f-1";

const pdf = (text = "%PDF-1.4 report") =>
  new File([text], "report.pdf", { type: "application/pdf" });

const fileRow = (status: "PENDING" | "READY" | "REJECTED", over = {}) => ({
  id: "f-1",
  purpose: "consultation-attachment",
  filename: "report.pdf",
  contentType: "application/pdf",
  sizeBytes: status === "PENDING" ? null : 15,
  status,
  rejectionReason: null,
  expiresAt: "2026-12-27T05:00:00.000Z",
  completedAt: status === "PENDING" ? null : "2026-12-27T04:00:00.000Z",
  createdAt: "2026-12-27T04:00:00.000Z",
  ...over,
});

/** What the bucket's CORS rule answers (docs/deployment-render.md). */
const CORS = {
  "access-control-allow-origin": APP,
  "access-control-allow-methods": "GET, PUT",
  "access-control-allow-headers": "content-type",
};

/** The backend's answers, and what reached storage. */
function backend({
  storageStatus = 200,
  complete = fileRow("READY"),
  sizeBytes = 15,
  cors = true,
}: {
  storageStatus?: number;
  complete?: ReturnType<typeof fileRow>;
  sizeBytes?: number;
  cors?: boolean;
} = {}) {
  const seen: {
    started?: unknown;
    stored?: { method: string; type: string | null; bytes: string };
  } = {};
  server.use(
    http.post(`${API}/files/uploads`, async ({ request }) => {
      seen.started = await request.json();
      return HttpResponse.json(
        {
          success: true,
          data: {
            file: fileRow("PENDING"),
            upload: {
              method: "PUT",
              url: `${STORAGE}?X-Amz-SignedHeaders=content-length%3Bcontent-type%3Bhost&X-Amz-Signature=abc`,
              headers: { "content-type": "application/pdf" },
              sizeBytes,
              expiresAt: "2026-12-27T04:05:00.000Z",
            },
          },
        },
        { status: 201 },
      );
    }),
    // The browser asks first whether a cross-origin PUT is allowed.
    http.options(
      STORAGE,
      () => new HttpResponse(null, { status: 204, headers: cors ? CORS : {} }),
    ),
    http.put(STORAGE, async ({ request }) => {
      seen.stored = {
        method: request.method,
        type: request.headers.get("content-type"),
        bytes: await request.text(),
      };
      return new HttpResponse(null, {
        status: storageStatus,
        headers: cors ? CORS : {},
      });
    }),
    http.post(`${API}/files/f-1/complete`, () => ok({ file: complete })),
  );
  return seen;
}

describe("uploadFile", () => {
  it("PUTs the file's own bytes with the signed headers, then completes it", async () => {
    const seen = backend();
    const stored = await uploadFile(pdf(), "consultation-attachment");
    expect(seen.started).toEqual({
      purpose: "consultation-attachment",
      filename: "report.pdf",
      contentType: "application/pdf",
      sizeBytes: 15,
    });
    expect(seen.stored).toEqual({
      method: "PUT",
      type: "application/pdf",
      bytes: "%PDF-1.4 report",
    });
    expect(stored.status).toBe("READY");
  });

  it("a refusal from storage is an upload failure, and nothing is completed", async () => {
    backend({ storageStatus: 403 });
    let completed = false;
    server.use(
      http.post(`${API}/files/f-1/complete`, () => {
        completed = true;
        return ok({ file: fileRow("READY") });
      }),
    );
    const err = await uploadFile(pdf(), "consultation-attachment").catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 403, errorCode: "UPLOAD_FAILED" });
    expect(completed).toBe(false);
  });

  it("a bucket without the CORS rule fails as an interrupted upload", async () => {
    const seen = backend({ cors: false });
    await expect(
      uploadFile(pdf(), "consultation-attachment"),
    ).rejects.toMatchObject({ errorCode: "NETWORK_ERROR" });
    expect(seen.stored).toBeUndefined();
  });

  it("does not send a file whose size no longer matches the signed one", async () => {
    const seen = backend({ sizeBytes: 999 });
    const err = await uploadFile(pdf(), "consultation-attachment").catch(
      (e: unknown) => e,
    );
    expect(err).toMatchObject({ errorCode: "UPLOAD_FAILED", status: 409 });
    expect(seen.stored).toBeUndefined();
  });

  it("a file the backend rejects after checking its bytes is an error", async () => {
    backend({
      complete: fileRow("REJECTED", {
        rejectionReason: "The file content is not application/pdf",
      }),
    });
    await expect(
      uploadFile(pdf(), "consultation-attachment"),
    ).rejects.toMatchObject({
      errorCode: "FILE_REJECTED",
      detail: "The file content is not application/pdf",
    });
  });

  it("a cancelled upload stops before storage", async () => {
    const seen = backend();
    const controller = new AbortController();
    controller.abort();
    await expect(
      uploadFile(pdf(), "consultation-attachment", () => {}, controller.signal),
    ).rejects.toMatchObject({ errorCode: "ABORTED" });
    expect(seen.stored).toBeUndefined();
  });
});
