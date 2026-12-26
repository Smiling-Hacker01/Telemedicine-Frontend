import type { NextConfig } from "next";

/** Headers for every response. The Content Security Policy is set per request in middleware (it carries a nonce). */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Calls need the camera and microphone on this origin only; payments may use the Payment Request API.
  {
    key: "Permissions-Policy",
    value:
      'camera=(self), microphone=(self), geolocation=(), payment=(self "https://api.razorpay.com")',
  },
  ...(process.env.SESSION_COOKIE_SECURE === "false"
    ? []
    : [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains",
        },
      ]),
];

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default config;
