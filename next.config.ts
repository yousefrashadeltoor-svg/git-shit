import type { NextConfig } from "next";

/**
 * Default builds are normal server builds (used by the preview).
 * When GH_PAGES=1 the build becomes a fully static export so it can be served
 * from GitHub Pages.
 */
const isPages = process.env.GH_PAGES === "1";

const nextConfig: NextConfig = {
  ...(isPages
    ? {
        output: "export" as const,
        basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
        images: { unoptimized: true },
        trailingSlash: true,
      }
    : {}),
};

export default nextConfig;
