import { writable, type Writable } from "svelte/store";
import { readStorage, writeStorage } from "../lib/persistence.js";

export const WEEKLY_TASKS = [
  "Icebind",
  "EDA",
  "ETA",
  "Teshin",
  "Iron Wake",
  "Netracells",
  "Archon Hunt",
] as const;

const STORAGE_PREFIX = "vexstria_weekly_";

function utcWeekStart(now = new Date()): string {
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const daysSinceMonday = (monday.getUTCDay() + 6) % 7;
  monday.setUTCDate(monday.getUTCDate() - daysSinceMonday);
  return monday.toISOString().slice(0, 10);
}

let activeWeek = utcWeekStart();
const stores = {} as Record<(typeof WEEKLY_TASKS)[number], Writable<boolean>>;

function readTask(task: (typeof WEEKLY_TASKS)[number]): boolean {
  const key = STORAGE_PREFIX + task.toLowerCase().replace(/\\s+/g, "-");
  const raw = readStorage(key);
  // Preserve existing checkmarks for the remainder of this UTC week while
  // migrating the old boolean format to the week-stamped format.
  if (raw === "1" || raw === "0") {
    writeStorage(key, JSON.stringify({ weekStart: activeWeek, checked: raw === "1" }));
    return raw === "1";
  }
  try {
    const parsed: unknown = JSON.parse(raw ?? "null");
    if (parsed && typeof parsed === "object" && "weekStart" in parsed && "checked" in parsed) {
      const value = parsed as { weekStart?: unknown; checked?: unknown };
      return value.weekStart === activeWeek && value.checked === true;
    }
  } catch {
    // Missing or unreadable values start unchecked in the current week.
  }
  return false;
}

function saveTask(task: (typeof WEEKLY_TASKS)[number], checked: boolean): void {
  writeStorage(
    STORAGE_PREFIX + task.toLowerCase().replace(/\s+/g, "-"),
    JSON.stringify({ weekStart: activeWeek, checked }),
  );
}

for (const task of WEEKLY_TASKS) {
  const store = writable(readTask(task));
  stores[task] = {
    subscribe: store.subscribe,
    set(value: boolean): void {
      saveTask(task, value);
      store.set(value);
    },
    update(fn: (value: boolean) => boolean): void {
      store.update((current) => {
        const next = fn(current);
        saveTask(task, next);
        return next;
      });
    },
  };
}

function resetForNewWeek(): void {
  const nextWeek = utcWeekStart();
  if (nextWeek !== activeWeek) {
    activeWeek = nextWeek;
    for (const task of WEEKLY_TASKS) stores[task].set(false);
  }
  scheduleNextReset();
}

let resetTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleNextReset(): void {
  if (resetTimer !== null) clearTimeout(resetTimer);
  const now = new Date();
  const nextMonday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const daysUntilMonday = (8 - now.getUTCDay()) % 7 || 7;
  nextMonday.setUTCDate(nextMonday.getUTCDate() + daysUntilMonday);
  nextMonday.setUTCHours(0, 0, 0, 0);
  resetTimer = setTimeout(resetForNewWeek, Math.max(1, nextMonday.getTime() - now.getTime()));
}

if (typeof window !== "undefined") {
  scheduleNextReset();
  window.addEventListener("focus", resetForNewWeek);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") resetForNewWeek();
  });
}

export const weeklyTaskChecks = stores;
