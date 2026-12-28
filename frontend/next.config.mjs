const CACHE_FOR_A_DAY = [{ key: "Cache-Control", value: "public, max-age=86400" }];
const CACHE_FOR_A_YEAR = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
const SAFE_DEFAULTS = [
  // Stops a browser guessing that a file is a script, and another site framing the page.
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The Docker image sets this so it only carries the files the server needs.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Without these, starting the app leaves a file in the folder that nobody asked for.
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: {
    // Transformers.js also ships Node only backends that the browser bundle must skip.
    resolveAlias: {
      sharp: { browser: "./scripts/empty.js" },
      "onnxruntime-node": { browser: "./scripts/empty.js" },
    },
  },
  headers: async () => [
    { source: "/:path*", headers: SAFE_DEFAULTS },
    { source: "/models/:path*", headers: CACHE_FOR_A_YEAR },
    { source: "/ort/:path*", headers: CACHE_FOR_A_YEAR },
    { source: "/pglite/:path*", headers: CACHE_FOR_A_DAY },
    { source: "/video/:path*", headers: CACHE_FOR_A_DAY },
    { source: "/pgvector/:path*", headers: CACHE_FOR_A_DAY },
  ],
};

export default nextConfig;
