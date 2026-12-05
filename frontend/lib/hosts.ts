// Which address serves what. With APP_HOST set (e.g. "app.zcron.online"), the
// public website stays on the main domain and everything people sign in to lives
// on the app subdomain. Without it (local work, previews) nothing is redirected.

/** Pages that belong to the app, including everything under them. */
const APP_PAGES = ["/app", "/login", "/register", "/forgot-password", "/magic-link", "/redeem", "/recover-codes", "/join"];

/** Public website pages. */
const SITE_PAGES = [
  "/about", "/contact", "/faq", "/getting-started", "/inquiry", "/mobile", "/payments-guide",
  "/acceptable-use", "/billing-policy", "/policies", "/pricing", "/privacy", "/refund-policy", "/security", "/terms",
];

const under = (path: string, pages: string[]) => pages.some((page) => path === page || path.startsWith(`${page}/`));

/**
 * The full address for a link that starts with "/", so that hovering it shows
 * where it really goes: app pages on the app address, website pages (and home)
 * on the main one. Unchanged when the addresses aren't configured.
 */
export function addressFor(href: string, siteUrl: string | undefined, appUrl: string | undefined): string {
  if (!siteUrl || !appUrl || !href.startsWith("/") || href.startsWith("//")) return href;
  const path = href.split(/[?#]/)[0];
  if (under(path, APP_PAGES)) return `${appUrl}${href}`;
  if (path === "/" || under(path, SITE_PAGES)) return `${siteUrl}${href}`;
  return href;
}

/**
 * The address a request should move to, or null to serve it where it is.
 * `path` includes no query string; the caller keeps it.
 */
export function hostRedirect(host: string, path: string, appHost: string | undefined): { host: string; path: string } | null {
  if (!appHost) return null;
  const requested = host.toLowerCase().split(":")[0];
  const app = appHost.toLowerCase();
  const root = app.slice(app.indexOf(".") + 1);
  if ((requested === root || requested === `www.${root}`) && under(path, APP_PAGES)) return { host: app, path };
  if (requested === app && under(path, SITE_PAGES)) return { host: root, path };
  // The app's own home page is the dashboard (which asks you to sign in first).
  if (requested === app && path === "/") return { host: app, path: "/app" };
  return null;
}
