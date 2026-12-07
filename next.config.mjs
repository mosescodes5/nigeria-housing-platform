/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

// In development, proxies such as GitHub Codespaces make the browser origin differ from the host header,
// and Next.js then rejects Server Actions. Trust those origins in development only.
// `next dev` runs with NODE_ENV=development; `next build` and `next start` use production, where the list is empty.
const devOrigins = process.env.NODE_ENV !== "production" ? ["localhost:3000", "*.app.github.dev"] : [];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Pins the project root so a stray lockfile in a parent folder is not picked up.
  outputFileTracingRoot: import.meta.dirname,
  experimental: { serverActions: { bodySizeLimit: "6mb", allowedOrigins: devOrigins } },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
