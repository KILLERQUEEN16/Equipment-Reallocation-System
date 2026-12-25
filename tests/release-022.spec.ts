import { readFile } from "node:fs/promises";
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
  await nav("Open menu", "Daily briefing");
  await page.getByRole("button", { name: "Review first priority" }).click();
  await expect(page.locator(".cc-problem")).toContainText("Skybound Trampoline Park");
  await expect(page.getByText(/Internal escalation:/)).toBeVisible();
  await page.getByLabel("Autonomy level").selectOption("2");
  const row = page.locator(".intervention").first();
  await row.getByRole("button", { name: "Prepare assignment" }).click();
  const prepared = page.getByRole("region", { name: "Prepared intervention" });
  await prepared
    .getByRole("checkbox", { name: /Include the proposed deadline/ })
    .check();
  const expected = await page.locator(".cc-comparison strong").last().innerText();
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
  expect(expected).toBe(audit.after.risk.normalized + "/100");
  expect(audit.after.status).toBe("Blocked");

  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: /Track prerequisite/ }).click();
  await expect(dialog.getByLabel("Title", { exact: true })).toHaveValue("Approve brand assets");
  await dialog.getByLabel("Status", { exact: true }).selectOption("Completed");
  await dialog.getByLabel("Resolution", { exact: true }).fill("Venue manager approved the brand assets.");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Open source task" }).click();
  await dialog.getByLabel("Status", { exact: true }).selectOption("Completed");
  await dialog.getByLabel("Resolution", { exact: true }).fill("Verified the handoff with the venue manager.");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("The task for this incident is completed.")).toBeVisible();

  await nav("Open menu", "Data and settings");
  const taskDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Tasks CSV", exact: true }).click();
  const taskFile = await taskDownload;
  const taskCsv = await readFile((await taskFile.path())!, "utf8");
  expect(taskCsv.split("\r\n")).toHaveLength(121);
  expect(taskCsv).toContain('"c0"');
  expect(taskCsv).toContain('"t1","External","Onboarding","Verified the handoff with the venue manager."');
  const clientDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Clients CSV", exact: true }).click();
  const clientFile = await clientDownload;
  const clientCsv = await readFile((await clientFile.path())!, "utf8");
  expect(clientCsv.split("\r\n")).toHaveLength(321);
  expect(clientCsv).toContain('"c0","Skybound Trampoline Park"');
  await page.getByRole("combobox", { name: "Language" }).selectOption("pt-BR");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await nav("Abrir menu", "Histórico de atividades");
  const entry = page.locator(".audit-record").filter({ hasText: "Aprovação registrada" }).first();
  await expect(entry).toContainText("Aprovação registrada");
  await expect(entry).toContainText("Antes");
  await expect(entry).toContainText("Depois");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar histórico em CSV" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("activity.csv");
});
