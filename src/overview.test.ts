import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setLanguage } from "./locale";
import { evaluate } from "./intelligence/core";
import { seed, type Task } from "./model";
import {
  matchesTaskWindow,
  operationalBriefing,
  operationalOverview,
} from "./overview";

describe("coerência do painel operacional", () => {
  beforeEach(() => setLanguage("pt-BR"));
  afterEach(() => setLanguage("en"));
  it("faz os filtros abrirem as mesmas tarefas contadas no painel", () => {
    const data = seed();
    data.tasks = data.tasks.slice(0, 6).map(
      (task, index): Task => ({
        ...task,
        status: index === 4 ? "Completed" : "Pending",
        due: [
          "2026-06-30",
          "2026-07-01",
          "2026-07-08",
          "2026-07-09",
          "2026-06-30",
          "2026-07-02",
        ][index],
      }),
    );
    const today = "2026-07-01";
    const { counts } = operationalOverview(data, evaluate(data, today));
    expect(counts.open).toBe(5);
    expect(counts.overdue).toBe(1);
    expect(counts.upcoming).toBe(3);
    const select = (filter: string) =>
      data.tasks
        .filter((task) => matchesTaskWindow(task, filter, today))
        .map((task) => task.id);
    expect(select("Open")).toEqual(["t0", "t1", "t2", "t3", "t5"]);
    expect(select("Overdue")).toEqual(["t0"]);
    expect(select("Upcoming")).toEqual(["t1", "t2", "t5"]);
  });

  it("agrupa o foco por registro e mantém o modo observação sem recomendações", () => {
    const data = seed();
    const report = evaluate(data);
    const view = operationalOverview(data, report);
    expect(
      view.alerts.find((alert) => alert.target === "t0")?.reasons.length,
    ).toBeGreaterThan(1);
    expect(
      view.priorities.filter((alert) => alert.target === "t0"),
    ).toHaveLength(1);
    expect(operationalBriefing(data, report, 0)).not.toMatch(
      /Próxima ação|Atribua a|ACOMPANHAMENTO DE CLIENTES/,
    );
    expect(operationalBriefing(data, report, 1)).toMatch(
      /Próxima ação|Atribua a/,
    );
  });
});
