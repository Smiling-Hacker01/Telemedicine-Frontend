import { ApiError, browserApi, unwrapData, type Schema } from "@/lib/api";

/** Upload purposes the backend accepts, with its limits (mirrors files.purposes on the backend). */
export const UPLOAD_PURPOSES = {
  "doctor-verification": {
    types: ["application/pdf", "image/png", "image/jpeg"],
    maxBytes: 10 * 1024 * 1024,
  },
  "consultation-attachment": {
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp"],
    maxBytes: 20 * 1024 * 1024,
  },
} as const;

export type UploadPurpose = keyof typeof UPLOAD_PURPOSES;
export type StoredFile = Schema<"File">;

/** Checks a file before any request, so the user hears about a wrong type or size at once. */
export function checkFile(file: File, purpose: UploadPurpose): string | null {
  const rule = UPLOAD_PURPOSES[purpose];
  if (!(rule.types as readonly string[]).includes(file.type)) {
    const names = rule.types
      .map((t) => t.split("/")[1]?.toUpperCase())
      .join(", ");
    return `This file type isn't accepted. Use ${names}.`;
  }
  if (file.size === 0) return "This file is empty.";
  if (file.size > rule.maxBytes)
    return `This file is larger than ${rule.maxBytes / (1024 * 1024)} MB.`;
  return null;
}

function postToStorage(
  upload: Schema<"PresignedUpload">,
  file: File,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(
      upload.fields as Record<string, string>,
    ))
      form.append(key, value);
    form.append(upload.fileField, file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", upload.url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(
            new ApiError({
              status: xhr.status || 502,
              errorCode: "UPLOAD_FAILED",
              detail: "The file couldn't be stored. Please try again.",
            }),
          );
    xhr.onerror = () =>
      reject(
        new ApiError({
          status: 0,
          errorCode: "NETWORK_ERROR",
          detail:
            "The upload was interrupted. Check your connection and try again.",
        }),
      );
    xhr.onabort = () =>
      reject(
        new ApiError({
          status: 0,
          errorCode: "ABORTED",
          detail: "The upload was cancelled.",
        }),
      );
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(form);
  });
}

/**
 * The three steps: ask for a presigned form, send the bytes straight to
 * storage, then ask the backend to check and accept the file.
 */
export async function uploadFile(
  file: File,
  purpose: UploadPurpose,
  onProgress: (fraction: number) => void = () => {},
  signal?: AbortSignal,
): Promise<StoredFile> {
  const api = browserApi();
  const started = await unwrapData(
    api.POST("/api/v1/files/uploads", {
      body: {
        purpose,
        filename: file.name,
        contentType:
          file.type as (typeof UPLOAD_PURPOSES)[UploadPurpose]["types"][number],
        sizeBytes: file.size,
      },
    }),
  );
  await postToStorage(started.upload, file, onProgress, signal);
  const done = await unwrapData(
    api.POST("/api/v1/files/{id}/complete", {
      params: { path: { id: started.file.id } },
    }),
  );
  const stored = done.file;
  if (stored.status !== "READY") {
    throw new ApiError({
      status: 422,
      errorCode: "FILE_REJECTED",
      detail:
        stored.rejectionReason ??
        "The file was not accepted. Please choose another one.",
    });
  }
  return stored;
}

/** Opens a short-lived download link in a new tab. */
export async function openFile(fileId: string): Promise<void> {
  const link = await unwrapData(
    browserApi().GET("/api/v1/files/{id}/download", {
      params: { path: { id: fileId } },
    }),
  );
  window.open(link.download.url, "_blank", "noopener,noreferrer");
}
