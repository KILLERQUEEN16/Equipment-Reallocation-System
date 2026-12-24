import { test, expect, devices } from "@playwright/test";

test.use({ ...devices["Pixel 7"], locale: "en-US" });

test("English defaults on mobile and a recovery plan persists as structured Portuguese audit", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.getByRole("heading", { name: "Operations dashboard" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Overdue tasks/ }).click();
  await expect(
    page.getByRole("combobox", { name: "Filter records" }),
  ).toHaveValue("Overdue");
  await expect(page.locator(".operational-table tr").nth(1)).toHaveCSS(
    "display",
    "grid",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const nav = async (open: string, destination: string) => {
    await page.getByRole("button", { name: open, exact: true }).click();
    await page.getByRole("button", { name: destination, exact: true }).click();
  };
  await nav("Open menu", "Intelligence center");
  await page.getByLabel("Autonomy level").selectOption("2");
  const row = page.locator(".intervention").first();
  await row.getByRole("button", { name: "Prepare assignment" }).click();
  const prepared = page.getByRole("region", { name: "Prepared intervention" });
  await prepared
    .getByRole("checkbox", { name: /Include the proposed deadline/ })
    .check();
  await prepared
    .getByRole("button", { name: "Approve assignment", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Approval recorded by AEGIS-05",
  );
  const audit = await page.evaluate(
    () => JSON.parse(localStorage.getItem("lazarus-ul001-v1")!).audit[0],
  );
  expect(audit.before.due).not.toBe(audit.after.due);
  expect(audit.after.risk.normalized).toBeLessThan(
    audit.before.risk.normalized,
  );
  expect(audit.dependencies).toEqual(["t1"]);
  await page.getByRole("combobox", { name: "Language" }).selectOption("pt-BR");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await nav("Abrir menu", "Histórico de atividades");
  const entry = page.locator(".audit-record").first();
  await expect(entry).toContainText("Aprovação registrada");
  await expect(entry).toContainText("Antes");
  await expect(entry).toContainText("Depois");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar histórico em CSV" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("activity.csv");
});
