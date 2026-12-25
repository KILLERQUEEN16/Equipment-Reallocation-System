import { devices, expect, test } from "@playwright/test";

const pixel = devices["Pixel 7"];

for (const [surface, options] of [
  ["desktop", { viewport: { width: 1280, height: 900 } }],
  ["mobile", { viewport: pixel.viewport, deviceScaleFactor: pixel.deviceScaleFactor, isMobile: true, hasTouch: true }],
] as const) {
  test.describe(surface, () => {
    test.use({ ...options, locale: "pt-BR" });

    test("switches interface and active intervention EN → PT-BR → EN", async ({ page }) => {
      await page.goto("/");
      const html = page.locator("html");
      const locale = page.locator(".locale-control select");
      const brand = page.locator(".workspace-brand");
      const navigate = async (name: string) => {
        const menu = page.locator(".workspace-menu");
        if (await menu.isVisible()) await menu.click();
        await page.getByRole("button", { name, exact: true }).first().click();
      };

      await expect(html).toHaveAttribute("lang", "en");
      await expect(html).toHaveAttribute("translate", "no");
      await expect(page.locator('meta[name="google"]')).toHaveAttribute("content", "notranslate");
      await expect(locale).toHaveValue("en");
      await expect(brand).toHaveText(/Lazarus.*UL-001/);
      await expect(brand).toHaveAttribute("translate", "no");
      await expect(page).toHaveTitle("Lazarus UL-001 · Operations coordination");
      await expect(page.getByRole("heading", { name: "Operations dashboard" })).toBeVisible();
      await expect(page.getByRole("button", { name: /Active clients/ })).toBeVisible();

      await expect(page.locator(".alert-row").first()).toContainText("has no owner.");
      await expect(page.locator(".alert-row").first()).not.toContainText("está");

      await navigate("Intelligence center");
      await page.getByRole("button", { name: /ATLAS-01/ }).click();
      await expect(page.locator(".cc-event")).toContainText("Review overdue onboarding tasks with the client owner.");
      await page.getByRole("button", { name: /NEXUS-02/ }).click();
      await expect(page.locator(".cc-event")).toContainText(/has \d+\/\d+ open tasks/);
      await expect(page.locator(".cc-node code[translate=no]")).toHaveCount(7);
      await page.getByLabel("Autonomy level").selectOption("2");
      await page.getByRole("button", { name: "Review recommended assignment" }).click();

      await locale.selectOption("pt-BR");
      await expect(html).toHaveAttribute("lang", "pt-BR");
      await expect(page).toHaveTitle("Lazarus UL-001 · Coordenação operacional");
      await expect(page.getByRole("heading", { name: "Inteligência operacional", exact: true })).toBeVisible();
      await expect(brand).toHaveText(/Lazarus.*UL-001/);
      await expect(page.locator(".cc-event")).toContainText(/tem \d+\/\d+ tarefas em aberto/);
      const review = page.getByRole("region", { name: "Intervenção preparada" });
      await expect(review).toContainText("Atribua a Casey Patel");
      await expect(review).toContainText(/dias? de atraso/);
      await review.getByRole("checkbox", { name: /Incluir novo prazo/ }).check();
      await review.getByRole("button", { name: "Aprovar atribuição", exact: true }).click();
      await expect(page.getByRole("status")).toContainText("Aprovação registrada pelo AEGIS-05.");

      await locale.selectOption("en");
      await expect(html).toHaveAttribute("lang", "en");
      await expect(page.getByRole("status")).toContainText("Approval recorded by AEGIS-05.");
      await expect(page.getByRole("status")).toContainText("Risk 85 → 51/100.");
      await expect(page.locator(".cc-event")).toContainText("Observed risk: 85/100 → 51/100");
      await expect(page.locator(".cc-event")).not.toContainText("Não definido");
      await navigate("Activity history");
      const record = page.locator("article.audit-record").first();
      await expect(record).toContainText("Approval recorded");
      await expect(record).toContainText("Complete onboarding handoff");
      await expect(record).toContainText("Before");
      await expect(record).toContainText("After");
      await expect(record).toContainText("Blocked");
      await expect(record.locator("code")).toHaveText("AEGIS-05");

      await locale.selectOption("pt-BR");
      await expect(record).toContainText("Aprovação registrada");
      await expect(record).toContainText("Concluir transição da implantação");
      await expect(record).toContainText("Bloqueada");
      await page.reload();
      await expect(html).toHaveAttribute("lang", "pt-BR");
      await expect(locale).toHaveValue("pt-BR");
      await expect(page.getByRole("heading", { name: "Painel de operações" })).toBeVisible();
      await expect(page.getByRole("button", { name: /Clientes ativos/ })).toBeVisible();

      await locale.selectOption("en");
      await page.reload();
      await expect(html).toHaveAttribute("lang", "en");
      await expect(locale).toHaveValue("en");
      await expect(page.getByRole("heading", { name: "Operations dashboard" })).toBeVisible();
      await expect(brand).toHaveText(/Lazarus.*UL-001/);
    });
  });
}
