// Turns any backend/tunnel error into a message that is safe to show a user.
// Never surfaces endpoints, URLs, hostnames, stack traces, HTML error pages or
// raw status codes. Mirrors frontend/lib/errors.ts; used by src/lib/api.ts so
// every ApiError message is already clean when a screen shows it.

const GENERIC: Record<number, string> = {
  0: "We couldn't reach Zcron. Check your connection and try again.",
  400: "That request couldn't be completed. Check the details and try again.",
  401: "Your session has ended. Please sign in again.",
  403: "You don't have permission to do that.",
  404: "We couldn't find what you were looking for. It may have been moved or removed.",
  405: "That action isn't available here.",
  408: "That took too long. Please try again.",
  409: "That conflicts with a recent change. Refresh and try again.",
  413: "That file or request is too large.",
  422: "Some details are missing or invalid. Check the form and try again.",
  429: "Too many attempts. Please wait a moment and try again.",
};

const SERVER_ERROR = "Something went wrong on our side. Please try again in a moment.";

// Framework defaults that read like internals rather than guidance.
const FRAMEWORK_MESSAGES = new Set([
  "not found",
  "method not allowed",
  "internal server error",
  "bad request",
  "unauthorized",
  "forbidden",
  "request failed",
  "fetch failed",
  "unprocessable entity",
  "bad gateway",
  "service unavailable",
  "gateway timeout",
]);

// Anything that looks like an endpoint, URL, host, file path or stack trace.
const LEAKY = [
  /https?:\/\//i,
  /\blocalhost\b|\b\d{1,3}(\.\d{1,3}){3}\b|\b[a-z][\w-]*(\.[a-z][\w-]*)+:\d{2,5}\b/i,
  /(^|[\s"'(])\/(api|v\d+|proxy|download|auth|_next)\b/i,
  /\bapi\/v\d+\b/i,
  /traceback|stack trace|\bat\s+\S+\s*\(|\.(py|ts|tsx|js|mjs):\d+/i,
  /\b(ECONN\w+|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|UND_ERR_\w+)\b/,
  /<\/?(html|body|head|title|h1|pre)\b/i,
  /\b(sqlalchemy|psycopg|asyncpg|sqlite3?|pydantic|starlette|uvicorn|fastapi|redis)\b/i,
  /request failed \(\d{3}\)/i,
  /\bngrok\b|ERR_NGROK_\d+/i,
];

export function genericMessage(status: number): string {
  if (status >= 500) return SERVER_ERROR;
  return GENERIC[status] ?? GENERIC[400];
}

function humanizeField(loc: unknown): string {
  if (!Array.isArray(loc)) return "";
  const parts = loc.filter((p) => typeof p === "string" && !["body", "query", "path", "header", "cookie"].includes(p));
  const last = parts[parts.length - 1];
  if (typeof last !== "string") return "";
  const words = last.replace(/_id$/, "").replace(/[_-]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : "";
}

function humanizeIssue(item: unknown): string {
  if (typeof item === "string") return item;
  if (!item || typeof item !== "object") return "";
  const issue = item as { loc?: unknown; msg?: unknown };
  const msg = typeof issue.msg === "string" ? issue.msg.replace(/^Value error,\s*/i, "") : "";
  const field = humanizeField(issue.loc);
  if (!field) return msg;
  if (/^field required$/i.test(msg)) return `${field} is required`;
  return msg ? `${field}: ${msg}` : "";
}

/** True when a message is safe and useful to show as-is. */
export function isSafeMessage(text: string): boolean {
  const t = text.trim();
  if (!t || t.length > 300) return false;
  if (FRAMEWORK_MESSAGES.has(t.toLowerCase().replace(/[.!]+$/, ""))) return false;
  return !LEAKY.some((re) => re.test(t));
}

/**
 * Best user-facing message for an error response.
 * `body` is the parsed JSON body (or null); `status` is the HTTP status (0 = network).
 */
export function friendlyError(status: number, body: unknown): string {
  // Server errors: never trust the text, it can carry internals.
  if (status === 0 || status >= 500) return genericMessage(status);

  const raw = body && typeof body === "object" && "detail" in body ? (body as { detail: unknown }).detail : null;

  let text = "";
  if (typeof raw === "string") text = raw;
  else if (Array.isArray(raw)) text = raw.map(humanizeIssue).filter(Boolean).slice(0, 3).join("; ");

  return isSafeMessage(text) ? text.trim() : genericMessage(status);
}

const DEFAULT_FALLBACK = "Something went wrong. Please try again.";

// Browser/parser noise that is never useful to a user.
const NOISE = /unexpected token|not valid json|json\.parse|unexpected end of json|failed to fetch|networkerror|network request failed|load failed|aborted|is not a function|cannot read propert|undefined|null/i;

/**
 * Message to show for a caught error. Keeps clean messages (our own copy and
 * sanitized ApiError/BackendError text); replaces anything leaky or technical.
 */
export function userMessage(err: unknown, fallback: string = DEFAULT_FALLBACK): string {
  if (err instanceof TypeError && /fetch|network|load failed/i.test(err.message)) return genericMessage(0);
  if (err instanceof SyntaxError) return fallback;
  const text = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  return text && isSafeMessage(text) && !NOISE.test(text) ? text.trim() : fallback;
}

/** `detail` from a parsed error body when it is safe to show, else the fallback. */
export function safeDetail(body: unknown, fallback: string): string {
  const raw = body && typeof body === "object" && "detail" in body ? (body as { detail: unknown }).detail : null;
  return typeof raw === "string" && isSafeMessage(raw) ? raw.trim() : fallback;
}
