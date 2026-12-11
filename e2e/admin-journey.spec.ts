import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";

test("a complaint filed by a customer reaches the staff compliance queue", async ({
  page,
  browser,
}) => {
  const subject = `E2E complaint ${randomUUID().slice(0, 8)}`;

  // Customer registers and files a complaint.
  await page.goto("/register");
  await page.getByLabel("Full name").fill("E2E Complainant");
  await page.getByLabel("Email").fill(`e2e-${randomUUID()}@example.test`);
  await page.getByLabel("Password").fill("correct-horse-9");
  await page.getByLabel("I accept the Terms and Conditions.").check();
  await page.getByLabel("I have read the Privacy Notice.").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/dashboard/support");
  await page.getByLabel("Subject").fill(subject);
  await page
    .getByLabel("What happened?")
    .fill("The automated end-to-end suite is checking that complaints reach staff.");
  await page.getByRole("button", { name: "Submit complaint" }).click();
  await expect(page.getByText("Your complaint has been recorded.")).toBeVisible();

  // Customers cannot see the staff area.
  expect((await page.goto("/admin/compliance"))?.status()).toBe(404);

  // The seeded demo administrator sees it.
  const adminContext = await browser.newContext();
  const admin = await adminContext.newPage();
  await admin.goto("/login");
  await admin.getByLabel("Email").fill("admin@example.test");
  await admin.getByLabel("Password").fill("DemoPass-12345");
  await admin.getByRole("button", { name: "Sign in" }).click();
  await expect(admin).toHaveURL(/\/dashboard$/);
  await admin.goto("/admin/compliance");
  await expect(admin.getByText(subject)).toBeVisible();
  await admin.goto("/admin/finance");
  await expect(
    admin.getByText(/Balanced|All \d+ customer balances reconcile/).first(),
  ).toBeVisible();
  await adminContext.close();
});
