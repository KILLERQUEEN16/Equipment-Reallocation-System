import { setLanguage } from "./locale";
import { operationalBriefing } from "./overview";
import { evaluate } from "./intelligence/core";
import { describe, it, expect, afterEach } from "vitest";
import {
  seed,
  metrics,
  progress,
  risks,
  validate,
  csv,
  owners,
  taskAudit,
} from "./model";
afterEach(() => setLanguage("en"));

describe("operational workflow", () => {
  it("creates the complete fictional workspace", () => {
    const d = seed();
    expect(d.clients).toHaveLength(320);
    expect(d.tasks).toHaveLength(120);
    expect(validate(d)).toBe(true);
    expect(owners).toHaveLength(15);
  });
  it("updates metrics, progress and risk after resolving the demo", () => {
    const d = seed();
    const before = metrics(d);
    const p = progress(d, "c0");
    expect(
      risks(d).some(
        (a) => a.target === "t0" && a.title === "Dependência pendente",
      ),
    ).toBe(true);
    d.tasks[0].owner = "Alex Morgan";
    d.tasks[1].status = "Completed";
    d.tasks[0].status = "Completed";
    expect(metrics(d).open).toBe(before.open - 2);
    expect(metrics(d).overdue).toBe(before.overdue - 2);
    expect(progress(d, "c0")).toBeGreaterThan(p);
    expect(
      risks(d).filter(
        (a) => a.kind === "task" && ["t0", "t1"].includes(a.target),
      ),
    ).toHaveLength(0);
  });
  it("rejects invalid backups and broken relationships", () => {
    expect(validate({ clients: [], tasks: [{}], activity: [] })).toBe(false);
    const d = seed();
    d.tasks[0].client = "missing";
    expect(validate(d)).toBe(false);
  });
  it("detects every required rule category", () => {
    const d = seed();
    d.tasks.forEach((t) => {
      if (t.id !== "t0") t.owner = "Alex Morgan";
    });
    const titles = risks(d).map((a) => a.title);
    for (const title of [
      "Entrega vencida",
      "Prazo próximo",
      "Dependência pendente",
      "Implantação atrasada",
      "Renovação próxima",
      "Equipe acima da capacidade",
      "Tarefa sem responsável",
    ])
      expect(titles).toContain(title);
  });
  it("roundtrips persistent data and produces a dynamic briefing", () => {
    const d = seed();
    expect(validate(JSON.parse(JSON.stringify(d)))).toBe(true);
    expect(operationalBriefing(d, evaluate(d), 1)).toContain(
      "Skybound Trampoline Park",
    );
    d.tasks.forEach((t) => (t.status = "Completed"));
    expect(operationalBriefing(d, evaluate(d), 1)).toContain(
      "0 tarefas em aberto, 0 vencidas",
    );
  });
  it("escapes CSV and neutralizes spreadsheet formulas", () => {
    expect(csv([{ name: "=SUM(A1)", notes: 'a,"b"' }])).toContain(
      '"\'=SUM(A1)"',
    );
    expect(csv([{ notes: 'a,"b"' }])).toContain('"a,""b"""');
  });
});

it("retains accountable resolution details in exportable history", () => {
  const d = seed();
  const old = { ...d.tasks[0] };
  d.tasks[0].owner = owners[0];
  d.tasks[0].status = "Completed";
  d.tasks[0].resolution =
    "Venue manager approved assets; coordinator verified the booking campaign.";
  setLanguage("pt-BR");
  const event = taskAudit(old, d.tasks[0], d.clients);
  expect(event).toContain("Responsável: Não definido → Alex Morgan");
  expect(event).toContain("Situação: Bloqueada → Concluída");
  expect(event).toContain("Resolução: Venue manager approved assets");
  expect(event).toContain("Skybound Trampoline Park");
});
it("onboarding progress ignores unrelated campaign commitments", () => {
  const d = seed();
  d.tasks[1].status = "Completed";
  expect(progress(d, "c0")).toBe(25);
  d.tasks.push({
    ...d.tasks[0],
    id: "campaign",
    kind: "Campaign",
    status: "Completed",
  });
  expect(progress(d, "c0")).toBe(25);
  expect(new Set(d.clients.map((c) => c.name)).size).toBe(320);
});
