import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("lazarus-language"))
      localStorage.setItem("lazarus-language", "pt-BR");
  });
});
test("create and edit client and task, protect dependencies, copy briefing", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Clientes", exact: true }).click();
  await page.getByRole("button", { name: "Novo cliente" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nome", { exact: true }).fill("Test Entertainment");
  await dialog.getByLabel("Marco", { exact: true }).fill("Kickoff");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await page
    .getByRole("textbox", { name: "Buscar registros" })
    .fill("Test Entertainment");
  await expect(page.locator(".client-card")).toHaveCount(1);
  await page.locator(".client-card").click();
  await dialog
    .getByLabel("Observações", { exact: false })
    .fill("Follow up tomorrow");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await page.getByRole("button", { name: "Tarefas", exact: true }).click();
  await page.getByRole("button", { name: "Nova tarefa" }).click();
  await dialog.getByLabel("Título", { exact: true }).fill("Test deliverable");
  await dialog
    .getByLabel("Tipo de tarefa", { exact: true })
    .selectOption("Follow-up");
  await dialog
    .getByLabel("Responsável", { exact: true })
    .selectOption("Jamie Chen");
  await dialog
    .getByLabel("Cliente vinculado", { exact: true })
    .selectOption({ label: "Test Entertainment" });
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Jamie Chen já atingiu o limite",
  );
  await dialog.getByLabel("Responsável", { exact: true }).selectOption("Casey Patel");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await page
    .getByRole("textbox", { name: "Buscar registros" })
    .fill("Test deliverable");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.locator("tbody tr").click();
  await dialog
    .getByLabel("Situação", { exact: true })
    .selectOption("Completed");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.locator("tbody")).toContainText("Concluída");
  await page.getByRole("button", { name: "Visão geral", exact: true }).click();
  await page
    .getByRole("button", { name: "Dados e configurações", exact: true })
    .click();
  await page.getByRole("button", { name: "Iniciar demonstração" }).click();
  await page.getByRole("button", { name: "Abrir tarefa", exact: true }).click();
  await dialog
    .getByLabel("Situação", { exact: true })
    .selectOption("Completed");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByRole("status")).toContainText("Defina um responsável");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await page
    .getByRole("button", { name: "Resumo diário", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Copiar resumo" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "RESUMO OPERACIONAL",
  );
});
