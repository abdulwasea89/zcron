// What error reports may contain. Sentry's defaults collect cookies, headers,
// request/response bodies, query strings, user info and local variables; here
// that would mean session tokens, passwords typed into login forms, magic-link
// and reset tokens in URLs, and members' personal data. All of it is off.
// Reports still carry the error, stack trace, route, browser and release.
// Shared by instrumentation.ts (server) and instrumentation-client.ts (browser).
import type * as Sentry from "@sentry/nextjs";

type DataCollection = NonNullable<Parameters<typeof Sentry.init>[0]>["dataCollection"];

export const sentryDataCollection: DataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
};
