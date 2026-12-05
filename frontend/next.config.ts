import path from "path";
import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  // Dev server only: let a phone reach it over the LAN or an ngrok tunnel. Without this,
  // Next blocks the dev scripts from those origins, the page never hydrates, and every
  // client-side control (like the mobile menu) is dead.
  allowedDevOrigins: ['10.35.197.85', '10.14.225.85', '*.ngrok-free.app', '*.ngrok-free.dev', '*.ngrok.app', '*.ngrok.io', '*.ngrok.dev'],
  turbopack: {
    root: path.resolve(__dirname),
  },

  // Don't advertise the framework in an X-Powered-By header.
  poweredByHeader: false,

  // <ViewTransition> (app/app/layout.tsx) needs no flag since Next 16.3: the
  // former experimental.viewTransition option was removed when it became stable.

  /* config options here */
  // reactCompiler runs via a Babel plugin on this Next version (16.2.10) — no
  // Rust port yet. It was pinning dev-server CPU (~62%) and thrashing disk on
  // every HMR recompile. Disabled to restore normal dev perf. Re-enable once on
  // Next 16.3+ with `experimental.turbopackRustReactCompiler: true`.
  // reactCompiler: true,

  // Rewrite /api/v1/* to backend for direct client API calls (eliminates proxy hop)
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8000";
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
};

// Error tracking. Does nothing at runtime until a DSN is set (see
// instrumentation*.ts). Source maps upload only when SENTRY_AUTH_TOKEN,
// SENTRY_ORG and SENTRY_PROJECT are set, and are then removed from the build
// so the original source is never served to browsers.
export default withSentryConfig(nextConfig, {
  silent: !process.env.CI,
  tunnelRoute: "/monitoring",
  sourcemaps: { deleteSourcemapsAfterUpload: true },
  telemetry: false,
});
