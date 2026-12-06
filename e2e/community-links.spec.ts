import { expect, test } from "@playwright/test";

import {
  closeElectronTestHarness,
  launchElectronTestHarness,
  type ElectronTestHarness,
} from "./electronTestHarness";

let harness: ElectronTestHarness | undefined;

test.beforeAll(async () => {
  harness = await launchElectronTestHarness("vexstria-credits-");
});

test.afterAll(async () => {
  await closeElectronTestHarness(harness);
  harness = undefined;
});

test("Credits opens from the sidebar and closes cleanly", async () => {
  const page = harness!.page;
  const sidebar = page.locator("#sidebar");
  await expect(sidebar).toBeVisible({ timeout: 90_000 });

  const credits = sidebar.locator("[data-credits-open]");
  await expect(credits).toBeVisible();
  await expect(credits).toHaveAttribute("aria-label", "Credits");
  await credits.click();

  const modal = page.getByRole("dialog", { name: "Credits" });
  await expect(modal).toBeVisible();
  await expect(modal).toContainText("This is a fork developed by CryZii");
  await modal.locator("section button.btn-secondary").click();
  await expect(modal).toHaveCount(0);
});
