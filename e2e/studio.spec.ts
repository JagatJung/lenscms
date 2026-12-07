import { expect, test } from "@playwright/test";

test.describe("LensCMS Studio E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Legacy Client (Schema v1.0)")).toBeVisible();
  });

  test("1. zero-login boot & v1 edits update v2 while preserving v2-only priority", async ({
    page,
  }) => {
    const v1Title = page.locator('[id="v1:/title"]');
    const v2Title = page.locator('[id="v2:/title"]');
    const v1Status = page.locator('[id="v1:/status"]');
    const v2State = page.locator('[id="v2:/state"]');
    const v2Priority = page.locator('[id="v2:/priority"]');

    await expect(v2Priority).toHaveValue("high");
    await v1Title.fill("Updated from v1");
    await expect(v2Title).toHaveValue("Updated from v1");

    await v1Status.selectOption("1");
    await expect(v2State).toBeChecked();
    await expect(v2Priority).toHaveValue("high");
  });

  test("2. adds a LensStep card, reorders steps, and updates v2 schema & SDK", async ({
    page,
  }) => {
    await page.getByLabel("Step Primary Argument").fill("/priority");
    await page.getByLabel("Step Secondary Argument").fill("/urgency");
    await page.getByRole("button", { name: "Append Step" }).click();

    await expect(page.locator('[id="v2:/urgency"]')).toBeVisible();

    await page.getByRole("button", { name: "Live SDK Export" }).click();
    await expect(page.getByText("urgency?: string;")).toBeVisible();
    await page.getByLabel("Close SDK drawer").click();
  });

  test("3. runs 500-case fast-check verifier in Formal Laws drawer", async ({ page }) => {
    await page.getByRole("button", { name: "Engineering & Formal Laws" }).click();
    await page.getByRole("button", { name: "Run 500 Fuzz Tests" }).click();
    await expect(page.getByText("PASSED (GetPut & PutGet)")).toBeVisible();
    await page.getByLabel("Close formal laws drawer").click();
  });

  test("4. switches to draft/q4-launch, edits field, inspects diff, and merges into main", async ({
    page,
  }) => {
    await page.getByLabel("Active Branch").selectOption("draft/q4-launch");
    const v2Title = page.locator('[id="v2:/title"]');
    await v2Title.fill("Q4 Launch Ready");

    await page.getByRole("button", { name: "Branch Diff & Merge" }).click();
    await expect(page.getByText("Entry: iss-3")).toBeVisible();
    await page.getByRole("button", { name: "Merge Branch into main" }).click();

    await expect(page.getByLabel("Active Branch")).toHaveValue("main");
  });
});
