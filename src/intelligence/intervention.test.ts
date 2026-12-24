import { projectInterventions } from "./core";
import { describe, expect, it } from "vitest";
import { capacity, date, owners, seed, type Task } from "../model";
import { approveInterventions, evaluate, rejectIntervention } from "./core";
import { validateAssignments, validateBackup } from "./engines";
import { consolidateIncidents } from "./incidents";
import { riskScale } from "./scoring";
import { loadWorkspace, persistWorkspace } from "../workspace";

describe("coordenação operacional", () => {
  it("consolida bloqueio, atraso e falta de responsável em um caso", () => {
    const data = seed();
    const report = evaluate(data);
    const cases = consolidateIncidents(data, report).filter(
      (item) => item.target === "t0",
    );
    expect(cases).toHaveLength(1);
    expect(cases[0].reasons).toEqual(
      expect.arrayContaining([
        "Entrega vencida",
        "Tarefa sem responsável",
        "Dependência pendente",
      ]),
    );
    expect(cases[0].rawScore).toBe(119);
    expect(cases[0].score).toBe(85);
    expect(riskScale(140)).toBe(100);
  });

  it("reserva capacidade entre propostas e rejeita um lote concorrente excessivo", () => {
    const data = seed();
    const report = evaluate(data);
    const assigned = new Map<string, number>();
    expect(report.proposals.length).toBeGreaterThan(3);
    for (const proposal of report.proposals) {
      const count = assigned.get(proposal.owner) ?? 0;
      expect(proposal.candidate.reserved).toBe(count);
      expect(proposal.candidate.projectedOpen).toBe(
        proposal.candidate.open + count + 1,
      );
      expect(proposal.candidate.projectedOpen).toBeLessThanOrEqual(capacity);
      assigned.set(proposal.owner, count + 1);
    }
    const [first, second] = report.proposals;
    const crowded = {
      ...data,
      tasks: [
        ...data.tasks,
        ...Array.from(
          { length: capacity - 1 },
          (_, i): Task => ({
            ...data.tasks[1],
            id: `extra-${i}`,
            owner: owners[5],
            dependency: "",
            status: "Pending",
          }),
        ),
      ],
    };
    expect(() =>
      validateAssignments(crowded, [
        { taskId: first.taskId, owner: owners[5] },
        { taskId: second.taskId, owner: owners[5] },
      ]),
    ).toThrow(/capacidade/);
    const revised = approveInterventions(data, [first, second], 2);
    expect(
      revised.activity
        .slice(0, 2)
        .every((line) => line.includes("Risco observado")),
    ).toBe(true);
    expect(revised.tasks.find((task) => task.id === second.taskId)?.owner).toBe(
      second.owner,
    );
    expect(() => approveInterventions(revised, [first, second], 2)).toThrow(
      /evidências mudaram/,
    );
  });

  it("registra rejeição sem reatribuir, preserva a decisão após recarga e bloqueia aprovação", () => {
    const data = seed();
    const [proposal] = evaluate(data).proposals;
    const rejected = rejectIntervention(
      data,
      proposal,
      2,
      "Aguardando confirmação do cliente",
    );
    expect(rejected.tasks).toEqual(data.tasks);
    expect(rejected.activity[0]).toContain("Aguardando confirmação do cliente");
    let stored: null | string = null;
    const storage = {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    };
    persistWorkspace(storage, data, rejected);
    const reloaded = loadWorkspace(storage).data;
    expect(
      evaluate(reloaded).proposals.some(
        (item) => item.taskId === proposal.taskId,
      ),
    ).toBe(false);
    expect(() => approveInterventions(reloaded, [proposal], 2)).toThrow(
      /evidências mudaram/,
    );
  });
});

describe("plano de recuperação com prazo e auditoria estruturada", () => {
  it("calcula o mesmo risco no plano e após aplicação e mantém o bloqueio real", () => {
    const data = seed();
    const today = date();
    const proposal = evaluate(data, today).proposals.find(
      (item) => item.taskId === "t0",
    )!;
    expect(proposal.recoveryDue).toBeDefined();
    expect(proposal.dependencies).toContain("t1");
    const forecast = projectInterventions(data, [proposal], today, [
      proposal.taskId,
    ]);
    expect(forecast.next.tasks[0].due).toBe(proposal.recoveryDue);
    const next = approveInterventions(data, [proposal], 2, today, [
      proposal.taskId,
    ]);
    expect(next.tasks).toEqual(forecast.next.tasks);
    const measured = forecast.review.ranked.find(
      (item) => item.task.id === "t0",
    )!;
    const event = next.audit![0];
    expect(event.record.id).toBe("t0");
    expect(event.before?.due).toBe(data.tasks[0].due);
    expect(event.after.due).toBe(proposal.recoveryDue);
    expect(event.after.risk).toEqual({
      normalized: measured.score,
      raw: measured.rawScore,
    });
    expect(event.evidence.reduce((sum, item) => sum + item.points, 0)).toBe(
      proposal.rawScore,
    );
    expect(next.tasks[0].dependency).toBe("t1");
    expect(next.tasks[0].status).toBe("Blocked");
    expect(() =>
      approveInterventions(next, [proposal], 2, today, [proposal.taskId]),
    ).toThrow(/evidências mudaram/);
  });

  it("valida os campos estruturados ao carregar cópias", () => {
    const data = seed();
    const proposal = evaluate(data).proposals[0];
    const rejected = rejectIntervention(data, proposal, 2, "Validar agenda.");
    expect(rejected.audit?.[0]).toMatchObject({
      decision: "Rejected",
      reason: "Validar agenda.",
      record: { id: proposal.taskId },
    });
    expect(validateBackup(rejected)).toBe(true);
    const invalid = {
      ...rejected,
      audit: [{ ...rejected.audit![0], at: "invalid" }],
    };
    expect(validateBackup(invalid)).toBe(false);
  });
});
