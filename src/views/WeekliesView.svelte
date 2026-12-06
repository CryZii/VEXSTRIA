<script lang="ts">
  import { derived } from "svelte/store";
  import { WEEKLY_TASKS, weeklyTaskChecks } from "../stores/weeklies.js";

  const weeklyChecks = derived(
    WEEKLY_TASKS.map((task) => weeklyTaskChecks[task]),
    (values) =>
      Object.fromEntries(
        WEEKLY_TASKS.map((task, index) => [task, values[index] ?? false]),
      ) as Record<(typeof WEEKLY_TASKS)[number], boolean>,
  );
</script>

<section class="view active">
  <div class="mx-auto flex w-full max-w-[1040px] flex-col gap-4 py-4">
    <header class="view-header mb-0">
      <div class="flex flex-col gap-1">
        <h2>Weeklies</h2>
        <p class="m-0 text-sm text-text-secondary">
          Your weekly checklist. Progress automatically resets every Monday at 00:00 UTC.
        </p>
      </div>
    </header>

    <div class="grid gap-3 sm:grid-cols-2">
      {#each WEEKLY_TASKS as task (task)}
        <label
          class="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-bg-soft px-4 py-3 text-sm text-text-primary transition-colors hover:bg-bg-hover"
        >
          <input
            type="checkbox"
            checked={$weeklyChecks[task]}
            on:change={(event) => weeklyTaskChecks[task].set(event.currentTarget.checked)}
            class="h-4 w-4 accent-[var(--accent)]"
          />
          <span>{$weeklyChecks[task] ? "✓ " : ""}{task}</span>
        </label>
      {/each}
    </div>
  </div>
</section>
