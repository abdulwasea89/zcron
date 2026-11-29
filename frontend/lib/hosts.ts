// Which address serves what. With APP_HOST set (e.g. "app.zcron.online"), the
// public website stays on the main domain and everything people sign in to lives
// on the app subdomain. Without it (local work, previews) nothing is redirected.

/** Pages that belong to the app, including everything under them. */
const APP_PAGES = ["/app", "/login", "/register", "/forgot-password", "/magic-link", "/redeem", "/recover-codes", "/join"];

/**
 * The address a request should move to, or null to serve it where it is.
 * `path` includes no query string; the caller keeps it.
 */
export function hostRedirect(host: string, path: string, appHost: string | undefined): { host: string; path: string } | null {
  if (!appHost) return null;
  const requested = host.toLowerCase().split(":")[0];
  const app = appHost.toLowerCase();
  const root = app.slice(app.indexOf(".") + 1);
  const isAppPage = APP_PAGES.some((page) => path === page || path.startsWith(`${page}/`));
  if ((requested === root || requested === `www.${root}`) && isAppPage) return { host: app, path };
  // The app's own home page is the dashboard (which asks you to sign in first).
  if (requested === app && path === "/") return { host: app, path: "/app" };
  return null;
}
