import { isOwnSender, isPopupRequest, sanitizeExtractResult, MAX_TEXT_LENGTH } from "../src/background/messages";

// storage.ts touches chrome.* only inside functions, so sanitizePreferences is safe to import.
(globalThis as any).chrome = { storage: {} };
import { sanitizePreferences, MAX_STORED_REPORTS } from "../src/shared/storage";

describe("message validation", () => {
  it("accepts only this extension as sender", () => {
    expect(isOwnSender({ id: "abc" }, "abc")).toBe(true);
    expect(isOwnSender({ id: "other" }, "abc")).toBe(false);
    expect(isOwnSender({}, "abc")).toBe(false);
    expect(isOwnSender({ id: "abc" }, undefined)).toBe(false);
  });

  it("accepts only known popup requests with no extra fields", () => {
    expect(isPopupRequest({ type: "SCAN_REQUEST" })).toBe(true);
    expect(isPopupRequest({ type: "CLEAR_REPORTS" })).toBe(true);
    expect(isPopupRequest({ type: "EXTRACT_REQUEST" })).toBe(false);
    expect(isPopupRequest({ type: "SCAN_REQUEST", payload: "x" })).toBe(false);
    expect(isPopupRequest("SCAN_REQUEST")).toBe(false);
    expect(isPopupRequest(null)).toBe(false);
  });

  it("cleans the content script's answer", () => {
    const r = sanitizeExtractResult({ text: "a".repeat(MAX_TEXT_LENGTH + 10), meta: { url: 1, title: "t", language: "pt" } });
    expect("text" in r && r.text.length).toBe(MAX_TEXT_LENGTH);
    expect("meta" in r && r.meta.url).toBe("");
    expect(sanitizeExtractResult({ text: 5 })).toEqual({ error: "Invalid extraction result" });
    expect(sanitizeExtractResult(undefined)).toEqual({ error: "Invalid extraction result" });
  });
});

describe("preference sanitizing", () => {
  it("falls back to defaults on bad values", () => {
    const p = sanitizePreferences({ language: "xx", theme: 3, verbosity: "full", maxStoredReports: 999 });
    expect(["en", "pt", "es"]).toContain(p.language);
    expect(p.theme).toBe("system");
    expect(p.verbosity).toBe("full");
    expect(p.maxStoredReports).toBe(MAX_STORED_REPORTS);
  });

  it("handles missing or corrupt storage", () => {
    expect(sanitizePreferences(undefined).maxStoredReports).toBe(5);
    expect(sanitizePreferences("garbage").theme).toBe("system");
    expect(sanitizePreferences({ maxStoredReports: 2.5 }).maxStoredReports).toBe(5);
  });
});
