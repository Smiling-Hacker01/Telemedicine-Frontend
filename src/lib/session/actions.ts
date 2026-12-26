import "server-only";
import { cookies } from "next/headers";
import { publicEnv } from "@/config/env";
import { backendJson } from "./backend";
import { readClaims } from "./claims";
import {
  clearSession,
  cookieNames,
  cookieOptions,
  writeTokens,
  type TokenPair,
} from "./cookies";
import { isSameOriginWrite, json, problem } from "./http";

/**
 * The session routes: the only code that handles tokens. Each takes the
 * browser's JSON, calls the backend, keeps the tokens in httpOnly cookies and
 * answers with what the page needs (never a token).
 */

const MFA_TICKET_MINUTES = 5;

type Envelope = { data?: Record<string, unknown> } | null;

function pick(body: unknown, keys: readonly string[]): Record<string, unknown> {
  const source = (
    typeof body === "object" && body !== null ? body : {}
  ) as Record<string, unknown>;
  return Object.fromEntries(
    keys.filter((k) => source[k] !== undefined).map((k) => [k, source[k]]),
  );
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

/** Passes the backend's problem (and its retry-after) through unchanged. */
function passProblem(
  status: number,
  body: unknown,
  headers: Headers,
): Response {
  const h = new Headers({
    "content-type": "application/problem+json",
    "cache-control": "no-store",
  });
  const retry = headers.get("retry-after");
  if (retry) h.set("retry-after", retry);
  const correlation = headers.get("x-correlation-id");
  if (correlation) h.set("x-correlation-id", correlation);
  return new Response(
    JSON.stringify(
      body ?? {
        status,
        errorCode: `HTTP_${status}`,
        detail: "The request failed.",
      },
    ),
    {
      status,
      headers: h,
    },
  );
}

async function storeTokens(tokens: TokenPair): Promise<boolean> {
  const claims = readClaims(tokens.accessToken);
  if (!claims) return false;
  writeTokens(await cookies(), tokens, new Date(claims.expiresAt));
  return true;
}

function guard(request: Request): Response | null {
  return isSameOriginWrite(request, publicEnv.NEXT_PUBLIC_APP_URL)
    ? null
    : problem(
        403,
        "CROSS_SITE_REQUEST",
        "This request did not come from Divish Telemedicine.",
      );
}

const unavailable = () =>
  problem(
    502,
    "UPSTREAM_UNAVAILABLE",
    "We couldn't reach the Divish Telemedicine service. Please try again.",
  );

/** Calls the backend and, on success, stores `data.tokens`. */
async function exchange(
  request: Request,
  path: string,
  keys: readonly string[],
  options: {
    accessToken?: string | null;
    extraBody?: Record<string, unknown>;
    status?: number;
  } = {},
): Promise<{ response: Response } | { data: Record<string, unknown> }> {
  const blocked = guard(request);
  if (blocked) return { response: blocked };
  let result: Awaited<ReturnType<typeof backendJson>>;
  try {
    result = await backendJson(
      path,
      { ...pick(await readJson(request), keys), ...options.extraBody },
      { accessToken: options.accessToken ?? undefined },
    );
  } catch {
    return { response: unavailable() };
  }
  if (result.status < 200 || result.status >= 300)
    return {
      response: passProblem(result.status, result.body, result.headers),
    };
  const data = (result.body as Envelope)?.data ?? {};
  const tokens = data.tokens as TokenPair | undefined;
  if (tokens && !(await storeTokens(tokens)))
    return { response: unavailable() };
  return { data };
}

export async function signIn(request: Request): Promise<Response> {
  const r = await exchange(request, "/api/v1/auth/login", [
    "email",
    "password",
  ]);
  if ("response" in r) return r.response;
  if (r.data.mfaRequired === true && typeof r.data.mfaTicket === "string") {
    (await cookies()).set(
      cookieNames().mfaTicket,
      r.data.mfaTicket,
      cookieOptions(new Date(Date.now() + MFA_TICKET_MINUTES * 60_000)),
    );
    const user = r.data.user as { role?: string } | undefined;
    return json({ mfaRequired: true, role: user?.role ?? null });
  }
  return json({
    mfaRequired: false,
    user: r.data.user,
    notice: r.data.notice ?? null,
  });
}

export async function completeTwoStep(request: Request): Promise<Response> {
  const store = await cookies();
  const ticket = store.get(cookieNames().mfaTicket)?.value;
  if (!ticket)
    return problem(
      401,
      "MFA_TICKET_EXPIRED",
      "Your sign-in took too long. Please enter your password again.",
    );
  const body = (await request
    .clone()
    .json()
    .catch(() => ({}))) as { recoveryCode?: unknown };
  const useRecovery =
    typeof body.recoveryCode === "string" && body.recoveryCode.length > 0;
  const r = useRecovery
    ? await exchange(
        request,
        "/api/v1/auth/mfa/recovery-login",
        ["recoveryCode"],
        { extraBody: { mfaTicket: ticket } },
      )
    : await exchange(request, "/api/v1/auth/mfa/login", ["totpToken"], {
        extraBody: { mfaTicket: ticket },
      });
  if ("response" in r) return r.response;
  return json({
    user: r.data.user,
    remainingRecoveryCodes: r.data.remainingRecoveryCodes ?? null,
  });
}

export async function signUp(request: Request): Promise<Response> {
  const r = await exchange(request, "/api/v1/auth/register", [
    "email",
    "password",
    "role",
    "firstName",
    "lastName",
    "phone",
  ]);
  if ("response" in r) return r.response;
  return json({ user: r.data.user }, { status: 201 });
}

export async function changePassword(request: Request): Promise<Response> {
  const token = (await cookies()).get(cookieNames().access)?.value ?? null;
  const r = await exchange(
    request,
    "/api/v1/auth/change-password",
    ["currentPassword", "newPassword"],
    { accessToken: token },
  );
  if ("response" in r) return r.response;
  return json({ changed: true });
}

export async function confirmMfaEnrolment(request: Request): Promise<Response> {
  const token = (await cookies()).get(cookieNames().access)?.value ?? null;
  const r = await exchange(request, "/api/v1/auth/mfa/verify", ["token"], {
    accessToken: token,
  });
  if ("response" in r) return r.response;
  return json({
    mfaEnabled: r.data.mfaEnabled === true,
    recoveryCodes: r.data.recoveryCodes ?? [],
  });
}

/** Ends this session. Always clears the cookies, even if the backend can't be reached. */
export async function signOut(
  request: Request,
  everywhere = false,
): Promise<Response> {
  const blocked = guard(request);
  if (blocked) return blocked;
  const store = await cookies();
  const names = cookieNames();
  const access = store.get(names.access)?.value;
  const refresh = store.get(names.refresh)?.value;
  try {
    if (everywhere && access)
      await backendJson("/api/v1/auth/logout-all", {}, { accessToken: access });
    else if (refresh)
      await backendJson("/api/v1/auth/logout", { refreshToken: refresh });
  } catch {
    // The cookies go regardless; the refresh token expires on its own.
  }
  clearSession(store);
  return new Response(null, {
    status: 204,
    headers: { "cache-control": "no-store" },
  });
}
