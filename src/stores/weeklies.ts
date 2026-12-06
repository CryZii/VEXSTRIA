import { persistedBoolean } from "../lib/persistence.js";

export const WEEKLY_TASKS = [
  "Icebind",
  "EDA",
  "ETA",
  "Teshin",
  "Iron Wake",
  "Netracells",
] as const;

export const weeklyTaskChecks = Object.fromEntries(
  WEEKLY_TASKS.map((task) => [
    task,
    persistedBoolean(`vexstria_weekly_${task.toLowerCase().replace(/\\s+/g, "-")}`, false),
  ]),
) as Record<(typeof WEEKLY_TASKS)[number], ReturnType<typeof persistedBoolean>>;
