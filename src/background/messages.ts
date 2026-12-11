import type { DocumentMeta, ScanResult } from "../shared/types";

export type Message =
  | { type: "SCAN_REQUEST" }
  | { type: "SCAN_RESULT"; payload: ScanResult }
  | { type: "EXTRACT_REQUEST" }
  | { type: "EXTRACT_RESULT"; payload: { text: string; meta: DocumentMeta } | { error: string } }
  | { type: "GET_LAST_REPORT" }
  | { type: "CLEAR_REPORTS" };

export type MessageResponse<T extends Message["type"]> =
  T extends "SCAN_REQUEST" ? ScanResult :
  T extends "GET_LAST_REPORT" ? ScanResult :
  T extends "CLEAR_REPORTS" ? { ok: true } :
  never;

/** Requests the popup may send to the service worker. */
export type PopupRequest = Extract<Message, { type: "SCAN_REQUEST" | "GET_LAST_REPORT" | "CLEAR_REPORTS" }>;

const POPUP_REQUEST_TYPES = new Set<string>(["SCAN_REQUEST", "GET_LAST_REPORT", "CLEAR_REPORTS"]);

/** Largest page text accepted for analysis (2 MB of characters). Longer text is cut. */
export const MAX_TEXT_LENGTH = 2_000_000;
const MAX_META_LENGTH = 2_048;

/**
 * True when `sender` is this extension itself (popup, options page, service worker or a
 * content script it injected). Messages from anything else are ignored.
 */
export function isOwnSender(sender: { id?: string } | undefined, ownId: string | undefined): boolean {
  return !!ownId && sender?.id === ownId;
}

/** Type guard for a request coming from the popup. Rejects any other shape. */
export function isPopupRequest(message: unknown): message is PopupRequest {
  if (typeof message !== "object" || message === null) return false;
  const m = message as Record<string, unknown>;
  return typeof m.type === "string" && POPUP_REQUEST_TYPES.has(m.type) && Object.keys(m).length === 1;
}

/** Type guard for the service worker's request to the content script. */
export function isExtractRequest(message: unknown): boolean {
  return typeof message === "object" && message !== null && (message as { type?: unknown }).type === "EXTRACT_REQUEST";
}

/**
 * Validates the content script's answer, which comes from a page context, and returns a
 * cleaned copy: strings only, bounded lengths. Returns an error object for anything else.
 */
export function sanitizeExtractResult(
  value: unknown
): { text: string; meta: DocumentMeta } | { error: string } {
  if (typeof value !== "object" || value === null) return { error: "Invalid extraction result" };
  const v = value as Record<string, unknown>;
  if (typeof v.error === "string") return { error: v.error.slice(0, 500) };
  const meta = v.meta as Record<string, unknown> | undefined;
  if (typeof v.text !== "string" || typeof meta !== "object" || meta === null) {
    return { error: "Invalid extraction result" };
  }
  const str = (x: unknown) => (typeof x === "string" ? x.slice(0, MAX_META_LENGTH) : "");
  return {
    text: v.text.slice(0, MAX_TEXT_LENGTH),
    meta: { url: str(meta.url), title: str(meta.title), language: str(meta.language) },
  };
}
