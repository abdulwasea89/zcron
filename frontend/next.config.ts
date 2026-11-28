import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['10.35.197.85', '10.14.225.85'],
  turbopack: {
    root: path.resolve(__dirname),
  },

  experimental: {
    // Lets <ViewTransition> (app/app/layout.tsx) run navigations through the
    // browser's View Transitions API. Scoped per-link via transitionTypes, so
    // only the sidebar Overview tabs crossfade; every other navigation is
    // untouched (default: "none").
    viewTransition: true,
  },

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

export default nextConfig;
