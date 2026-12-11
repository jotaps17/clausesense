import { extractDocumentText, detectLanguage } from "./extractor";
import type { DocumentMeta } from "../shared/types";
import { isExtractRequest, isOwnSender } from "../background/messages";

declare const browser: typeof chrome;
const api: typeof chrome = typeof browser !== "undefined" ? browser : chrome;

// Guard against double injection: the service worker injects this script on every scan.
const w = window as unknown as { __clauseSenseListening?: boolean };
if (!w.__clauseSenseListening) {
  w.__clauseSenseListening = true;
  api.runtime.onMessage.addListener(onMessage);
}

function onMessage(message: unknown, sender: chrome.runtime.MessageSender, sendResponse: (r: unknown) => void): boolean {
  if (!isOwnSender(sender, api.runtime.id) || !isExtractRequest(message)) return false;
  try {
      const text = extractDocumentText();
      const meta: DocumentMeta = {
        url: window.location.href,
        title: document.title,
        language: detectLanguage(),
      };
      sendResponse({ text, meta });
    } catch (err) {
      sendResponse({ error: err instanceof Error ? err.message : "Extraction failed" });
    }
  return true;
}
