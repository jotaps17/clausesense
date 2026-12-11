import type { Report, UserPreferences } from "./types";
import { DEFAULT_PREFERENCES } from "./types";

const PREFS_KEY = "cs_preferences";
const REPORTS_KEY = "cs_reports";

declare const browser: typeof chrome;
const api: typeof chrome =
  typeof browser !== "undefined" ? browser : chrome;

export const MIN_STORED_REPORTS = 1;
export const MAX_STORED_REPORTS = 20;

const LANGUAGES: readonly UserPreferences["language"][] = ["en", "pt", "es"];
const THEMES: readonly UserPreferences["theme"][] = ["light", "dark", "system"];
const VERBOSITY: readonly UserPreferences["verbosity"][] = ["compact", "full"];

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

/**
 * Turns whatever is in storage (possibly old, edited or corrupt) into valid preferences.
 * Every field is checked; anything unexpected falls back to the default.
 */
export function sanitizePreferences(raw: unknown): UserPreferences {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const max = typeof r.maxStoredReports === "number" && Number.isInteger(r.maxStoredReports)
    ? Math.min(MAX_STORED_REPORTS, Math.max(MIN_STORED_REPORTS, r.maxStoredReports))
    : DEFAULT_PREFERENCES.maxStoredReports;
  return {
    language: oneOf(r.language, LANGUAGES, DEFAULT_PREFERENCES.language),
    theme: oneOf(r.theme, THEMES, DEFAULT_PREFERENCES.theme),
    verbosity: oneOf(r.verbosity, VERBOSITY, DEFAULT_PREFERENCES.verbosity),
    maxStoredReports: max,
  };
}

/**
 * Reports hold page URLs and excerpts, so they are kept in session storage: in memory only,
 * gone when the browser closes. Preferences hold nothing personal and stay in local storage.
 */
function reportArea(): chrome.storage.StorageArea {
  return api.storage.session ?? api.storage.local;
}

export async function getPreferences(): Promise<UserPreferences> {
  const result = await api.storage.local.get(PREFS_KEY);
  return sanitizePreferences(result[PREFS_KEY]);
}

export async function setPreferences(prefs: Partial<UserPreferences>): Promise<void> {
  const current = await getPreferences();
  await api.storage.local.set({ [PREFS_KEY]: sanitizePreferences({ ...current, ...prefs }) });
}

export async function getStoredReports(): Promise<Report[]> {
  const result = await reportArea().get(REPORTS_KEY);
  const reports = result[REPORTS_KEY];
  return Array.isArray(reports) ? (reports as Report[]) : [];
}

export async function saveReport(report: Report): Promise<void> {
  const prefs = await getPreferences();
  const reports = await getStoredReports();
  const updated = [report, ...reports].slice(0, prefs.maxStoredReports);
  await reportArea().set({ [REPORTS_KEY]: updated });
}

export async function clearReports(): Promise<void> {
  await reportArea().remove(REPORTS_KEY);
  // Older versions kept reports in local storage; remove those too.
  await api.storage.local.remove(REPORTS_KEY);
}

export async function getLastReport(): Promise<Report | undefined> {
  const reports = await getStoredReports();
  return reports[0];
}
