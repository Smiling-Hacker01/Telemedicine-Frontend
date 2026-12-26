import { json, problem } from "@/lib/session/http";
import { getSessionUser } from "@/lib/session/server";

export const dynamic = "force-dynamic";

/** The signed-in user (no tokens), for client code after profile or security changes. */
export async function GET(): Promise<Response> {
  const user = await getSessionUser();
  return user
    ? json({ user })
    : problem(401, "NOT_SIGNED_IN", "You are not signed in.");
}
