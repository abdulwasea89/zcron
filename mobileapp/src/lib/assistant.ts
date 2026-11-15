/**
 * Client for the backend AI assistant (`/api/v1/assistant`, owners/managers).
 *
 * Replies stream as server-sent events. React Native's built-in `fetch` can't
 * read a response body incrementally, so streaming uses `expo/fetch`, which
 * exposes a readable body on iOS, Android and web.
 *
 * Frames (see backend `routes/assistant.py`):
 *   { delta }            text to append to the answer
 *   { thinking }         reasoning summary while the model works
 *   { tool_start: { name, args } } / { tool_result }  a lookup, shown as "Checking …"
 *   { sources }          data areas the answer drew from
 *   { interrupt, awaiting_approval }  a write action waiting for a human OK
 *   { error }            the run failed
 *   { done, message_id, title }       end of the reply
 */
import { fetch as streamingFetch } from "expo/fetch";

import { BASE_URL, PREFIX, ApiError, api, refreshTokens } from "@/lib/api";
import { generateIdempotencyKey, markIdempotencyDone } from "@/lib/idempotency";
import { useAuthStore } from "@/stores/auth-store";
import { useOrgStore } from "@/stores/org-store";

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant" | string;
  content: string;
  error?: string | null;
  created_at: string;
  steps?: Record<string, unknown>[] | null;
  feedback?: "up" | "down" | null;
}

export interface Conversation {
  id: string;
  title: string;
  last_message_at: string;
  created_at: string;
}

export interface ConversationDetail extends Conversation {
  messages: AssistantMessage[];
}

/** A write the assistant proposes; nothing happens until the user approves. */
export interface Proposal {
  action: string;
  summary: string;
  args?: Record<string, unknown>;
}

export type StreamFrame =
  | { delta: string }
  | { thinking: string }
  | { tool_start: { name: string; args?: unknown } }
  | { tool_result: Record<string, unknown> }
  | { agent_start: { id?: string; name?: string; domain?: string } }
  | { sources: { kind?: string; id?: string; label?: string; href?: string }[] }
  | { interrupt: Proposal | Proposal[] | unknown; awaiting_approval: true }
  | { error: string }
  | { done: true; message_id?: string; title?: string }
  | Record<string, unknown>;

export const assistantApi = {
  list: () => api.get<Conversation[]>("/assistant/conversations"),
  get: (id: string) => api.get<ConversationDetail>(`/assistant/conversations/${id}`),
  create: (content: string) => api.post<ConversationDetail>("/assistant/conversations", { content }, { idempotent: true }),
  remove: (id: string) => api.del(`/assistant/conversations/${id}`, { idempotent: true }),
  feedback: (messageId: string, feedback: "up" | "down" | null) =>
    api.post<AssistantMessage>(`/assistant/messages/${messageId}/feedback`, { feedback }, { idempotent: true }),
  briefing: () => api.post<{ briefing: string }>("/assistant/briefing", undefined, { idempotent: true }),
};

function headers(idempotencyKey?: string): Record<string, string> {
  const { accessToken } = useAuthStore.getState();
  const { activeOrg } = useOrgStore.getState();
  const h: Record<string, string> = { "Content-Type": "application/json", Accept: "text/event-stream" };
  if (accessToken) h.Authorization = `Bearer ${accessToken}`;
  if (activeOrg?.id) h["X-Organization-Id"] = activeOrg.id;
  if (idempotencyKey) h["Idempotency-Key"] = idempotencyKey;
  return h;
}

/**
 * POST to a streaming endpoint and hand each parsed frame to `onFrame`.
 * Resolves when the stream ends. Retries once after refreshing an expired
 * session. `signal` cancels the stream (e.g. leaving the screen).
 */
async function stream(path: string, body: unknown, onFrame: (f: StreamFrame) => void, signal?: AbortSignal): Promise<void> {
  const endpoint = `${BASE_URL}${PREFIX}${path}`;
  const key = generateIdempotencyKey(path);
  const init = () => ({ method: "POST", headers: headers(key), body: JSON.stringify(body), signal });

  let res = await streamingFetch(endpoint, init());
  if (res.status === 401 && (await refreshTokens())) res = await streamingFetch(endpoint, init());
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = JSON.parse(await res.text());
      if (data?.detail) detail = String(data.detail);
    } catch { /* keep the generic message */ }
    throw new ApiError(res.status, detail);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    // No streaming body (unexpected) — parse the whole response at once.
    parseChunk(await res.text(), onFrame);
    markIdempotencyDone(key);
    return;
  }
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    // SSE events are separated by a blank line.
    let split: number;
    while ((split = buffer.indexOf("\n\n")) !== -1) {
      parseChunk(buffer.slice(0, split), onFrame);
      buffer = buffer.slice(split + 2);
    }
  }
  if (buffer.trim()) parseChunk(buffer, onFrame);
  markIdempotencyDone(key);
}

function parseChunk(chunk: string, onFrame: (f: StreamFrame) => void) {
  for (const event of chunk.split("\n\n")) {
    const data = event
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");
    if (!data) continue;
    try {
      onFrame(JSON.parse(data));
    } catch {
      /* ignore keep-alives and malformed frames */
    }
  }
}

/** Ask a follow-up (or, with `content` omitted, answer the trailing question). */
export function streamReply(conversationId: string, content: string | undefined, onFrame: (f: StreamFrame) => void, signal?: AbortSignal) {
  return stream(`/assistant/conversations/${conversationId}/stream`, content ? { content } : {}, onFrame, signal);
}

/** Approve or decline a proposed write and stream the rest of the reply. */
export function streamResume(conversationId: string, approved: boolean, onFrame: (f: StreamFrame) => void, signal?: AbortSignal) {
  return stream(`/assistant/conversations/${conversationId}/resume`, { resume: { approved } }, onFrame, signal);
}

/** Pull the proposal out of an interrupt payload (dict, list, or LangGraph `{ value }`). */
export function proposalOf(interrupt: unknown): Proposal | null {
  const first = Array.isArray(interrupt) ? interrupt[0] : interrupt;
  const value = first && typeof first === "object" && "value" in first ? (first as { value: unknown }).value : first;
  if (value && typeof value === "object" && "summary" in value) return value as Proposal;
  return null;
}

/** "get_revenue_summary" → "Checking revenue summary". */
export function toolLabel(name: string): string {
  const words = name.replace(/^(get|list|fetch|find|search|lookup)_/, "").replace(/_/g, " ");
  return `Checking ${words}`;
}
