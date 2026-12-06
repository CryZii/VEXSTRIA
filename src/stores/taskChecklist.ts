import { writable } from "svelte/store";
import { readStorage, writeStorage } from "../lib/persistence.js";

export type ChecklistSection = "daily" | "weekly" | "other";
type SectionProgress = { period: string; checks: Record<string, boolean> };
export type ChecklistProgress = Record<ChecklistSection, SectionProgress>;

const STORAGE_KEY = "vexstria_task_checklist_v1";

function utcDay(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function utcWeek(now = new Date()): string {
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}

function blank(section: ChecklistSection, now = new Date()): SectionProgress {
  return { period: section === "daily" ? utcDay(now) : section === "weekly" ? utcWeek(now) : "persistent", checks: {} };
}

function loadProgress(): ChecklistProgress {
  const fallback: ChecklistProgress = { daily: blank("daily"), weekly: blank("weekly"), other: blank("other") };
  try {
    const parsed: unknown = JSON.parse(readStorage(STORAGE_KEY) ?? "null");
    if (!parsed || typeof parsed !== "object") return fallback;
    const saved = parsed as Partial<ChecklistProgress>;
    const now = new Date();
    const result = { ...fallback };
    for (const section of ["daily", "weekly", "other"] as const) {
      const item = saved[section];
      if (!item || typeof item !== "object" || !item.checks || typeof item.checks !== "object") continue;
      const currentPeriod = blank(section, now).period;
      if (section !== "other" && item.period !== currentPeriod) continue;
      result[section] = { period: currentPeriod, checks: Object.fromEntries(Object.entries(item.checks).filter(([, value]) => value === true)) };
    }
    return result;
  } catch {
    return fallback;
  }
}

export const taskChecklistChecks = writable<ChecklistProgress>(loadProgress());

function persist(next: ChecklistProgress): void {
  writeStorage(STORAGE_KEY, JSON.stringify(next));
}

export function setTaskChecklistCheck(section: ChecklistSection, id: string, checked: boolean): void {
  taskChecklistChecks.update((current) => {
    const next = { ...current, [section]: { ...current[section], checks: { ...current[section].checks, [id]: checked } } };
    persist(next);
    return next;
  });
}

export function resetTaskChecklistSection(section: ChecklistSection): void {
  taskChecklistChecks.update((current) => {
    const next = { ...current, [section]: blank(section) };
    persist(next);
    return next;
  });
}

function refreshPeriods(): void {
  taskChecklistChecks.update((current) => {
    const now = new Date();
    const next = { ...current };
    let changed = false;
    for (const section of ["daily", "weekly"] as const) {
      const period = blank(section, now).period;
      if (current[section].period !== period) {
        next[section] = blank(section, now);
        changed = true;
      }
    }
    if (changed) persist(next);
    return changed ? next : current;
  });
  scheduleMidnightReset();
}

let resetTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleMidnightReset(): void {
  if (typeof window === "undefined") return;
  if (resetTimer) clearTimeout(resetTimer);
  const now = new Date();
  const nextMidnight = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  resetTimer = setTimeout(refreshPeriods, Math.max(1, nextMidnight.getTime() - now.getTime()));
}

if (typeof window !== "undefined") {
  scheduleMidnightReset();
  window.addEventListener("focus", refreshPeriods);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshPeriods();
  });
}
