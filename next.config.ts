import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const handoffSourceMaps = process.env.SENTRY_MAP_HANDOFF === "true";

const nextConfig: NextConfig = {
  ...(process.env.NEXT_R2 === "true" ? {
    assetPrefix: "https://assets-paperclean.tsilva.eu/site-assets/next",
    deploymentId: process.env.VERCEL_DEPLOYMENT_ID,
  } : {}),
  productionBrowserSourceMaps: handoffSourceMaps,
  poweredByHeader: false,
  ...(process.env.PAPERCLEAN_LOCAL_VAULT === "1"
    ? { logging: false as const, skipProxyUrlNormalize: true,
        typescript: { tsconfigPath: process.env.PAPERCLEAN_VAULT_TSCONFIG || "tsconfig.json" } }
    : {}),
  distDir: process.env.NEXT_DEV_OUTPUT_DIR || ".next",
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/api/(.*)",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

const uploadSourceMaps = process.env.REQUIRE_SOURCE_MAPS === "true";
const release = process.env.VERCEL_GIT_COMMIT_SHA;
if (handoffSourceMaps && (!process.env.NEXT_PUBLIC_SENTRY_DSN || !release)) {
  throw new Error("Missing public Sentry DSN or release for encrypted source-map handoff");
}
if (uploadSourceMaps && (!process.env.SENTRY_AUTH_TOKEN || !process.env.NEXT_PUBLIC_SENTRY_DSN || !release)) {
  throw new Error("Missing Sentry build token, public DSN, or release commit");
}

export default withSentryConfig(nextConfig, {
  org: "tsilva",
  project: "paperclean",
  authToken: uploadSourceMaps ? process.env.SENTRY_AUTH_TOKEN : undefined,
  release: { name: release, setCommits: false },
  sourcemaps: { disable: !uploadSourceMaps },
  webpack: { disableSentryConfig: !uploadSourceMaps },
  useRunAfterProductionCompileHook: uploadSourceMaps ? undefined : false,
  bundleSizeOptimizations: { excludeDebugStatements: true },
});
