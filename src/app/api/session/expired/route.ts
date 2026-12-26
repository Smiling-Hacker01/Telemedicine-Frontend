import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { clearSession } from "@/lib/session/cookies";

export const dynamic = "force-dynamic";

/**
 * Reached by a redirect when the backend no longer accepts the session
 * (signed out elsewhere, account deactivated). Clears the cookies and goes
 * to sign-in. It only ever ends a session, so a GET is safe here.
 */
export async function GET(request: Request): Promise<Response> {
  clearSession(await cookies());
  return NextResponse.redirect(
    new URL("/sign-in?reason=expired", request.url),
    { status: 303 },
  );
}
