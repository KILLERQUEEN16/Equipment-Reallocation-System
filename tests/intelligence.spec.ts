import { expect, test } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("lazarus-language"))
      localStorage.setItem("lazarus-language", "pt-BR");
  });
});

test("operator approves a coordinated approaching-deadline intervention", async ({
  page,
}) => {
  await page.goto("/");
  const snapshot = () =>
    page.evaluate(() => localStorage.getItem("lazarus-ul001-v1"));
  const initial = await snapshot();
  await page
    .getByRole("button", { name: "Central de inteligência", exact: true })
    .click();
  await expect(page.locator(".engine-card")).toHaveCount(7);
  await page.getByRole("button", { name: /CHRONOS-06/ }).click();
  await expect(
    page.getByRole("heading", { name: "Prazos e dependências" }),
  ).toBeVisible();
  await page.getByLabel("Nível de autonomia").selectOption("0");
  await expect(
    page.getByRole("heading", { name: "Fila de intervenções" }),
  ).toHaveCount(0);
  await page.getByLabel("Nível de autonomia").selectOption("1");
  await expect(
    page.getByRole("button", { name: "Preparar atribuição" }),
  ).toHaveCount(0);
  await page.getByLabel("Nível de autonomia").selectOption("2");
  await page.getByLabel("Somente prazos próximos").check();
  const row = page
    .locator(".intervention")
    .filter({ hasText: "Lucky Lane Bowling Center" })
    .filter({ hasText: "4 dias restantes" })
    .first();
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Preparar atribuição" }).click();
  const review = page.getByRole("region", { name: "Intervenção preparada" });
  await expect(review).toContainText(/Alex Morgan → (?!Alex Morgan)/);
  const risk = page.getByRole("region", { name: "Avaliação de risco" });
  await expect(risk).toContainText("Projeção se aprovada");
  await expect(risk).toContainText("Normalizado");
  expect(await snapshot()).toBe(initial);
  await review.getByRole("button", { name: "Aprovar atribuição" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Aprovação registrada pelo AEGIS-05",
  );
  await expect(row).toHaveCount(0);
  await expect(risk).toContainText("Após a aprovação");
  await expect(risk).toContainText("Normalizado");
  await page.reload();
  await page
    .getByRole("button", { name: "Histórico de atividades", exact: true })
    .click();
  await expect(page.locator(".history")).toContainText(
    "AEGIS-05 · Aprovação registrada",
  );
  await expect(page.locator(".history")).toContainText("Depois");
});

test("registra a rejeição sem mudar responsável e alterna o idioma", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Idioma" }).selectOption("en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page
    .getByRole("button", { name: "Intelligence center", exact: true })
    .click();
  await page.getByRole("button", { name: /CHRONOS-06/ }).click();
  await expect(
    page.getByRole("heading", { name: "Deadlines and dependencies" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Language" })).toHaveValue(
    "en",
  );
  await page.getByRole("combobox", { name: "Language" }).selectOption("pt-BR");
  await page
    .getByRole("button", { name: "Central de inteligência", exact: true })
    .click();
  await page.getByLabel("Nível de autonomia").selectOption("2");
  const first = page.locator(".intervention").first();
  const title = await first.locator("h3").innerText();
  await first.getByRole("button", { name: "Preparar atribuição" }).click();
  const review = page.getByRole("region", { name: "Intervenção preparada" });
  await review
    .getByRole("button", { name: "Rejeitar atribuição", exact: true })
    .click();
  await review
    .getByRole("textbox", { name: "Motivo da rejeição" })
    .fill("Aguardar aceite da janela de atendimento");
  await review.getByRole("button", { name: "Confirmar rejeição" }).click();
  await expect(page.getByRole("status")).toContainText("Rejeição registrada");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("lazarus-ul001-v1")!),
  );
  const task = saved.tasks.find(
    (item: { title: string }) => item.title === title,
  );
  expect(task.owner).toBe("");
  expect(saved.rejectedDecisions).toHaveLength(1);
  await page.reload();
  await page
    .getByRole("button", { name: "Histórico de atividades", exact: true })
    .click();
  await expect(page.locator(".history")).toContainText(
    "Aguardar aceite da janela de atendimento",
  );
});

test("aprova duas propostas em uma gravação após revisão de capacidade", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Central de inteligência", exact: true })
    .click();
  await page.getByLabel("Nível de autonomia").selectOption("2");
  await page
    .locator(".intervention")
    .nth(0)
    .getByRole("button", { name: "Preparar atribuição" })
    .click();
  await page
    .locator(".intervention")
    .nth(1)
    .getByRole("button", { name: "Preparar atribuição" })
    .click();
  const review = page.getByRole("region", { name: "Intervenção preparada" });
  await expect(review).toContainText("2 atribuições preparadas");
  expect(
    await page.evaluate(() => localStorage.getItem("lazarus-ul001-v1")),
  ).toBeNull();
  await review.getByRole("button", { name: "Aprovar atribuição" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Aprovação registrada pelo AEGIS-05",
  );
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("lazarus-ul001-v1")!),
  );
  const lines = saved.activity.filter((line: string) =>
    line.startsWith("AEGIS-05 | Aprovação registrada"),
  );
  expect(lines).toHaveLength(2);
  expect(lines.every((line: string) => line.includes("Risco observado"))).toBe(
    true,
  );
});

test("abre os sete núcleos com uma operação sem tarefas", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "lazarus-ul001-v1",
      JSON.stringify({ clients: [], tasks: [], activity: [] }),
    );
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Central de inteligência", exact: true })
    .click();
  await expect(page.locator(".engine-card")).toHaveCount(7);
  await expect(
    page.getByRole("region", { name: "Avaliação de risco" }),
  ).toContainText("Nenhuma tarefa em aberto.");
  await expect(
    page.getByRole("button", { name: "Executar avaliação" }),
  ).toBeVisible();
});
