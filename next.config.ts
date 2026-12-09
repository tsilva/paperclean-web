import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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

export default nextConfig;
