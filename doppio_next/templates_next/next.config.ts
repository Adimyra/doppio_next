import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/**
 * Dev: Next runs on :8080 and proxies Frappe endpoints to the bench
 * web server on :8001 (realtime socket connects directly to :9001).
 *
 * Prod: static export. `yarn build` runs `next build` and then
 * `scripts/copy-export.mjs`, which places assets in
 * `gitabook_next/public/gbs` (served at /assets/gitabook_next/gbs) and
 * HTML entry points in `gitabook_next/www`, so Frappe serves the app at /gbs.
 */
const nextConfig: NextConfig = {
  basePath: "/gbs",
  ...(isProd
    ? {
        output: "export" as const,
        assetPrefix: "/assets/gitabook_next/gbs",
        images: { unoptimized: true },
      }
    : {
        async rewrites() {
          const frappe = "http://127.0.0.1:8001";
          return ["api", "assets", "files", "private"].map((p) => ({
            source: `/${p}/:path*`,
            destination: `${frappe}/${p}/:path*`,
            basePath: false as const,
          }));
        },
      }),
};

export default nextConfig;
