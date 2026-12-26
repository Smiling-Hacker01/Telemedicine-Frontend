/** Content Security Policy for every page. The nonce changes per request. */
export interface CspInput {
  nonce: string;
  wsBaseUrl: string;
  connectOrigins: string[];
  dev: boolean;
  /** The app is served over https: ask browsers to upgrade any http request. Off for plain-http hosts, where it would break every request. */
  httpsOnly: boolean;
}

const RAZORPAY = [
  "https://checkout.razorpay.com",
  "https://api.razorpay.com",
  "https://lumberjack.razorpay.com",
];

export function buildCsp({
  nonce,
  wsBaseUrl,
  connectOrigins,
  dev,
  httpsOnly,
}: CspInput): string {
  const ws = new URL(wsBaseUrl);
  const wsOrigin = `${ws.protocol}//${ws.host}`;
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...RAZORPAY,
      ...(dev ? ["'unsafe-eval'"] : []),
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", "https://cdn.razorpay.com"],
    "font-src": ["'self'"],
    "connect-src": [
      "'self'",
      wsOrigin,
      ...connectOrigins,
      ...RAZORPAY,
      ...(dev ? ["ws:"] : []),
    ],
    "media-src": ["'self'", "blob:"],
    "worker-src": ["'self'", "blob:"],
    "frame-src": ["https://api.razorpay.com", "https://checkout.razorpay.com"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const policy = Object.entries(directives).map(
    ([k, v]) => `${k} ${[...new Set(v)].join(" ")}`,
  );
  if (httpsOnly) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}
