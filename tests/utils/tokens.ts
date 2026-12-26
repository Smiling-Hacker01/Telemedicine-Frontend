/** An unsigned token with the given claims; the app only reads claims, the backend verifies. */
export function fakeToken(claims: Record<string, unknown>): string {
  const enc = (v: unknown) =>
    Buffer.from(JSON.stringify(v)).toString("base64url");
  return `${enc({ alg: "HS256", typ: "JWT" })}.${enc(claims)}.signature`;
}

export const inOneHour = () => Math.floor(Date.now() / 1000) + 3600;
