import { describe, expect, it } from "vitest";
import { date, seed, capacity, owners } from "../model";
import { approveIntervention, evaluate, intelligenceBriefing } from "./core";
import { validateBackup } from "./engines";

describe("distributed intelligence", () => {
  it("coordinates seven reports and deterministic priority scores", () => {
    const data = seed();
    const report = evaluate(data);
    expect(new Set(report.events.map((event) => event.engine)).size).toBe(7);
    expect(report).toEqual(evaluate(data));
    expect(
      report.ranked.every(
        (item, index) => !index || item.score <= report.ranked[index - 1].score,
      ),
    ).toBe(true);
    const handoff = report.ranked.find((item) => item.task.id === "t0")!;
    expect(handoff.severity).toBe("Critical");
    expect(handoff.blockers.map((task) => task.id)).toEqual(["t1"]);
    expect(handoff.client?.client.name).toBe("Skybound Trampoline Park");
    expect(
      report.proposals.find((item) => item.taskId === "t0")?.steps.join(" "),
    ).toContain("Aprovar materiais da marca");
    expect(intelligenceBriefing(report, 0)).not.toContain("Atribua a Casey");
  });

  it("accounts for due-date contention and excludes owners at capacity", () => {
    const data = seed();
    const work = data.tasks.find((task) => task.id === "t0")!;
    data.tasks = [
      work,
      ...data.tasks.slice(1, capacity + 2).map((task, index) => ({
        ...task,
        owner: index < capacity ? owners[0] : owners[1],
        due: work.due,
        status: "Pending",
        dependency: "",
      })),
    ];
    const choice = evaluate(data).ranked.find(
      (item) => item.task.id === "t0",
    )!.candidate!;
    expect(choice.owner).toBe(owners[2]);
    expect(choice.open).toBe(0);
    expect(choice.sameDay).toBe(0);
  });

  it("requires explicit level 2 approval, updates metrics, audits and rejects stale proposals", () => {
    const data = seed();
    const original = JSON.stringify(data);
    const proposal = evaluate(data).proposals.find(
      (item) => item.taskId === "t6",
    )!;
    expect(proposal.remaining).toBe(4);
    expect(proposal.from).toBe(owners[0]);
    expect(() => approveIntervention(data, proposal, 1)).toThrow("nível 2");
    const approved = approveIntervention(data, proposal, 2);
    expect(JSON.stringify(data)).toBe(original);
    expect(approved.tasks.find((task) => task.id === "t6")).toEqual({
      ...data.tasks[6],
      owner: proposal.owner,
    });
    expect(approved.activity[0]).toContain("AEGIS-05 | Aprovação registrada");
    const updated = evaluate(approved);
    expect(
      updated.ranked.find((item) => item.task.id === "t6")?.ownerLoad,
    ).toBeLessThan(capacity);
    expect(updated.proposals.some((item) => item.taskId === "t6")).toBe(false);
    expect(
      updated.ranked.find((item) => item.task.id === "t6")!.score,
    ).toBeLessThan(proposal.score);
    const changed = {
      ...data,
      tasks: data.tasks.map((task) =>
        task.id === "t6" ? { ...task, due: date(5) } : task,
      ),
    };
    expect(() => approveIntervention(changed, proposal, 2)).toThrow(
      "evidências mudaram",
    );
    expect(() => approveIntervention(approved, proposal, 2)).toThrow(
      "evidências mudaram",
    );
  });

  it("finds schedule conflicts and rejects cyclic or malformed backups", () => {
    const data = seed();
    data.tasks[1].due = data.tasks[0].due;
    expect(
      evaluate(data).ranked.find((item) => item.task.id === "t0")?.conflict,
    ).toBe(true);
    data.tasks[1].dependency = "t0";
    expect(validateBackup(data)).toBe(false);
    expect(
      evaluate(data).events.find((event) => event.engine === "AEGIS-05")
        ?.status,
    ).toBe("Review needed");
    expect(validateBackup({ ...data, tasks: [null] })).toBe(false);
    expect(validateBackup(seed())).toBe(true);
  });
});
