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

/** Headers a browser sets by itself and refuses from a script. */
const BROWSER_SET_HEADERS = new Set(["content-length", "host"]);

const storageError = (status: number) =>
  new ApiError({
    status: status || 502,
    errorCode: "UPLOAD_FAILED",
    detail: "The file couldn't be stored. Please try again.",
  });

/**
 * PUTs the file's bytes to the presigned URL. The signature covers the
 * content type and the exact size, so the headers are sent as given and
 * the body is the file itself (the browser sets Content-Length from it).
 */
function putToStorage(
  upload: Schema<"PresignedUpload">,
  file: File,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  if (file.size !== upload.sizeBytes) {
    // The file changed on disk after the upload began; storage would refuse it.
    return Promise.reject(
      new ApiError({
        status: 409,
        errorCode: "UPLOAD_FAILED",
        detail: "The file changed while uploading. Please choose it again.",
      }),
    );
  }
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(
        new ApiError({
          status: 0,
          errorCode: "ABORTED",
          detail: "The upload was cancelled.",
        }),
      );
      return;
    }
    const xhr = new XMLHttpRequest();
    xhr.open(upload.method, upload.url);
    for (const [name, value] of Object.entries(upload.headers)) {
      if (!BROWSER_SET_HEADERS.has(name.toLowerCase()))
        xhr.setRequestHeader(name, value);
    }
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(storageError(xhr.status));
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
    xhr.send(file);
  });
}

/**
 * The three steps: ask for a presigned upload URL, send the bytes straight
 * to storage, then ask the backend to check and accept the file.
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
  await putToStorage(started.upload, file, onProgress, signal);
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
