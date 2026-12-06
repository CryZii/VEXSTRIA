<script lang="ts">
  import taskData from "../data/taskChecklist.json";
  import {
    resetTaskChecklistSection,
    setTaskChecklistCheck,
    taskChecklistChecks,
    type ChecklistSection,
  } from "../stores/taskChecklist.js";

  type Task = {
    id: string;
    title: string;
    text?: string;
    icon?: string;
    location?: string;
    terminal?: string;
    npc?: string;
    prereq?: string;
    info?: string;
    period?: string;
    subtasks?: Task[];
  };
  type FlatTask = Task & { depth: number };

  function flatten(tasks: Task[], depth = 0): FlatTask[] {
    return tasks.flatMap((task) => [
      { ...task, depth },
      ...(task.subtasks ? flatten(task.subtasks, depth + 1) : []),
    ]);
  }

  function cleanText(value: string | undefined): string {
    return (value ?? "")
      .replace(/<[^>]*>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&#x1F782;/g, "›");
  }

  const sections: { id: ChecklistSection; title: string; subtitle: string; tasks: FlatTask[] }[] = [
    { id: "daily", title: "Daily Tasks", subtitle: "Resets daily at 00:00 UTC", tasks: flatten(taskData.daily as Task[]) },
    { id: "weekly", title: "Weekly Tasks", subtitle: "Resets every Monday at 00:00 UTC", tasks: flatten(taskData.weekly as Task[]) },
    { id: "other", title: "Other Tasks", subtitle: "Rotating vendors and recurring activities", tasks: flatten(taskData.other as Task[]) },
  ];

  let collapsed: Record<ChecklistSection, boolean> = { daily: false, weekly: false, other: false };
  let hideCompleted = false;

  function iconUrl(icon: string | undefined): string | undefined {
    return icon
      ? `https://raw.githubusercontent.com/warframe-tools/Task-Checklist/main/sources/img/icons/tasks/${icon.split("/").map(encodeURIComponent).join("/")}`
      : undefined;
  }

  function completed(section: ChecklistSection, tasks: FlatTask[]): number {
    return tasks.filter((task) => $taskChecklistChecks[section].checks[task.id] === true).length;
  }

  function visibleTasks(section: ChecklistSection, tasks: FlatTask[]): FlatTask[] {
    if (!hideCompleted) return tasks;
    return tasks.filter((task) => !$taskChecklistChecks[section].checks[task.id]);
  }
</script>

<section class="view active">
  <div class="mx-auto flex w-full max-w-[1040px] flex-col gap-4 py-4">
    <header class="view-header mb-0">
      <div class="flex flex-col gap-1">
        <h2>Weeklies</h2>
        <p class="m-0 text-sm text-text-secondary">
          Daily, weekly, and rotating Warframe tasks. Your progress is saved locally and resets on the UTC schedule.
        </p>
      </div>
    </header>

    <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-bg-soft px-4 py-3">
      <label class="flex cursor-pointer items-center gap-2 text-sm text-text-secondary">
        <input type="checkbox" bind:checked={hideCompleted} class="h-4 w-4 accent-[var(--accent)]" />
        Hide completed tasks
      </label>
      <span class="text-xs text-text-secondary">Progress is saved on this device</span>
    </div>

    {#each sections as section (section.id)}
      <section class="overflow-hidden rounded-xl border border-border bg-bg-soft">
        <header class="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <button
            class="flex min-w-0 flex-1 items-center gap-3 text-left"
            on:click={() => (collapsed[section.id] = !collapsed[section.id])}
            aria-expanded={!collapsed[section.id]}
          >
            <span class="text-text-secondary">{collapsed[section.id] ? "▸" : "▾"}</span>
            <span class="flex min-w-0 flex-col gap-0.5">
              <span class="font-semibold text-text-primary">{section.title}</span>
              <span class="text-xs text-text-secondary">{section.subtitle}</span>
            </span>
            <span class="ml-auto whitespace-nowrap text-xs tabular-nums text-text-secondary">
              {completed(section.id, section.tasks)} / {section.tasks.length}
            </span>
          </button>
          <button
            class="rounded-md border border-border px-2.5 py-1.5 text-xs text-text-secondary transition-colors hover:bg-bg-hover"
            on:click={() => resetTaskChecklistSection(section.id)}
          >
            Reset
          </button>
        </header>

        {#if !collapsed[section.id]}
          <div class="grid gap-2 p-3 sm:grid-cols-2">
            {#each visibleTasks(section.id, section.tasks) as task (task.id)}
              <label
                class="flex min-w-0 cursor-pointer items-start gap-3 rounded-lg border border-border/70 bg-bg px-3 py-3 transition-colors hover:bg-bg-hover"
                style={`margin-left: ${Math.min(task.depth, 3) * 12}px`}
              >
                <input
                  type="checkbox"
                  checked={$taskChecklistChecks[section.id].checks[task.id] === true}
                  on:change={(event) => setTaskChecklistCheck(section.id, task.id, event.currentTarget.checked)}
                  class="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
                />
                {#if iconUrl(task.icon)}
                  <img src={iconUrl(task.icon)} alt="" class="mt-0.5 h-8 w-8 shrink-0 object-contain" loading="lazy" />
                {/if}
                <span class="flex min-w-0 flex-1 flex-col gap-1">
                  <span class:line-through={$taskChecklistChecks[section.id].checks[task.id] === true} class="text-sm font-medium text-text-primary">
                    {cleanText(task.title)}
                  </span>
                  {#if task.text}
                    <span class="text-xs leading-relaxed text-text-secondary">{cleanText(task.text)}</span>
                  {/if}
                  {#if task.location || task.npc || task.terminal || task.prereq || task.info}
                    <span class="flex flex-wrap gap-x-2 gap-y-1 text-[11px] leading-relaxed text-text-secondary">
                      {#if task.location}<span>{cleanText(task.location)}</span>{/if}
                      {#if task.npc}<span>• {cleanText(task.npc)}</span>{/if}
                      {#if task.terminal}<span>• {cleanText(task.terminal)}</span>{/if}
                      {#if task.prereq}<span>• {cleanText(task.prereq)}</span>{/if}
                      {#if task.info}<span>• {cleanText(task.info)}</span>{/if}
                    </span>
                  {/if}
                </span>
              </label>
            {/each}
          </div>
        {/if}
      </section>
    {/each}

    <p class="px-1 text-[11px] leading-relaxed text-text-secondary">
      Task list and icons adapted from
      <a class="underline hover:text-text-primary" href="https://github.com/warframe-tools/Task-Checklist" target="_blank" rel="noreferrer">Warframe Tools Task Checklist</a>
      (GPL-3.0). Warframe assets belong to Digital Extremes.
    </p>
  </div>
</section>
