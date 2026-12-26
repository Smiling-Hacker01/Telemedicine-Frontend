import { cookies } from "next/headers";
import { publicEnv } from "@/config/env";
import { clearSession, cookieNames } from "@/lib/session/cookies";
import { isSameOriginWrite, problem } from "@/lib/session/http";
import { forward } from "@/lib/session/proxy";

/** The browser's only way to the backend: adds the session from the httpOnly cookie. */
async function handle(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  if (!isSameOriginWrite(request, publicEnv.NEXT_PUBLIC_APP_URL)) {
    return problem(
      403,
      "CROSS_SITE_REQUEST",
      "This request did not come from Divish Telemedicine.",
    );
  }
  const { path } = await context.params;
  const store = await cookies();
  const token = store.get(cookieNames().access)?.value ?? null;
  const response = await forward(request, path, token);
  // The backend no longer accepts this session (signed out elsewhere, deactivated).
  if (response.status === 401 && token) clearSession(store);
  return response;
}

export const dynamic = "force-dynamic";
export {
  handle as GET,
  handle as POST,
  handle as PUT,
  handle as PATCH,
  handle as DELETE,
};
