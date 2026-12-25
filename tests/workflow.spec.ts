import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("lazarus-language"))
      localStorage.setItem("lazarus-language", "pt-BR");
  });
});
test("guided workflow, persistence, portability, and mobile", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Painel de operações" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Dados e configurações", exact: true })
    .click();
  await page.getByRole("button", { name: "Iniciar demonstração" }).click();
  await page.getByRole("button", { name: "Abrir tarefa", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Responsável", { exact: true })
    .selectOption("Casey Patel");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await page.getByRole("button", { name: "Ver riscos" }).click();
  await expect(
    page.getByRole("heading", { name: "Riscos operacionais" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Abrir pré-requisito" }).click();
  await dialog
    .getByLabel("Situação", { exact: true })
    .selectOption("Completed");
  await dialog
    .getByLabel("Resolução", { exact: true })
    .fill(
      "Venue manager approved assets; coordinator verified launch readiness.",
    );
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await page.getByRole("button", { name: "Voltar à tarefa" }).click();
  await dialog
    .getByLabel("Situação", { exact: true })
    .selectOption("Completed");
  await dialog
    .getByLabel("Resolução", { exact: true })
    .fill(
      "Venue manager approved assets; coordinator verified launch readiness.",
    );
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await page.getByRole("button", { name: "Ver painel" }).click();
  await expect(page.locator(".guide")).toContainText(
    "Acompanhe o progresso: 50%",
  );
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("lazarus-ul001-v1")!),
  );
  expect(saved.tasks.find((t: any) => t.id === "t0").status).toBe("Completed");
  await page
    .getByRole("button", { name: "Histórico de atividades", exact: true })
    .click();
  await expect(page.locator(".history")).toContainText(
    "Venue manager approved assets",
  );
  await expect(page.locator(".history")).toContainText("Casey Patel");
  await page.reload();
  await page.getByRole("button", { name: "Tarefas", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Buscar registros" })
    .fill("Concluir transição da implantação");
  await expect(page.locator("tbody")).toContainText("Concluída");
  await page.getByRole("button", { name: "Exibir quadro" }).click();
  await expect(page.locator(".kanban")).toContainText(
    "Concluir transição da implantação",
  );
  await page.getByRole("button", { name: "Dados e configurações" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar cópia JSON" }).click();
  expect((await downloadPromise).suggestedFilename()).toBe(
    "lazarus-backup.json",
  );
  await page.getByLabel("Restaurar cópia JSON").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(saved)),
  });
  await expect(page.getByRole("status")).toContainText("Cópia restaurada.");
  await page.getByRole("button", { name: "Redefinir demonstração" }).click();
  await page.getByRole("button", { name: "Confirmar redefinição" }).click();
  await expect(page.locator(".guide")).toContainText(
    "Acompanhe o progresso: 0%",
  );
  await page.screenshot({ path: "test-results/desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.getByRole("button", { name: "Clientes", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Carteira de clientes" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
});

test("searches the complete 320-venue portfolio and filters accountable work", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Clientes", exact: true }).click();
  await expect(page.locator(".pagination")).toContainText("Exibindo 24 de 320");
  await expect(page.locator(".client-card")).toHaveCount(24);
  await page.getByRole("button", { name: "Mostrar mais 24" }).click();
  await expect(page.locator(".client-card")).toHaveCount(48);
  await page
    .getByRole("textbox", { name: "Buscar registros" })
    .fill("Starlight Roller Rink · Summit 4");
  await expect(page.locator(".client-card")).toHaveCount(1);
  await page.locator(".client-card").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Ver tarefas do cliente" })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Buscar registros" }),
  ).toHaveValue("Starlight Roller Rink · Summit 4");
  await page.getByRole("textbox", { name: "Buscar registros" }).fill("");
  await page
    .getByRole("combobox", { name: "Filtrar por tipo" })
    .selectOption("Follow-up");
  await page
    .getByRole("combobox", { name: "Filtrar por responsável" })
    .selectOption("Jamie Chen");
  const rows = page.locator("tbody tr");
  for (const row of await rows.all()) {
    await expect(row).toContainText("Acompanhamento");
    await expect(row).toContainText("Jamie Chen");
  }
  await page.getByRole("button", { name: "Visão geral", exact: true }).click();
  await expect(page.locator(".workload")).toHaveCount(15);
  await expect(
    page.locator(".workload").filter({ hasText: "Alex Morgan" }),
  ).toContainText("Acima da capacidade");
});

test("indicador de vencimento abre as tarefas correspondentes e o teclado fecha o formulário", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Tarefas vencidas/ }).click();
  await expect(
    page.getByRole("combobox", { name: "Filtrar registros" }),
  ).toHaveValue("Overdue");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  const statuses = await page
    .locator("tbody tr td:nth-child(5)")
    .allTextContents();
  expect(statuses.every((status) => !status.includes("Concluída"))).toBe(true);
  const trigger = page.getByRole("button", {
    name: "Nova tarefa",
    exact: true,
  });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Editar tarefa" });
  await expect(
    dialog.getByRole("button", { name: "Fechar formulário" }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(
    dialog.getByRole("button", { name: "Salvar alterações" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
