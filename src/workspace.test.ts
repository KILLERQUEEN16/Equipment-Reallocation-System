import { describe, expect, it } from "vitest";
import { date, seed, validDate } from "./model";
import {
  loadWorkspace,
  persistWorkspace,
  saveClient,
  saveTask,
  storageKey,
} from "./workspace";

function memory(initial: string | null = null) {
  let stored = initial;
  return {
    getItem: () => stored,
    setItem: (key: string, value: string) => {
      expect(key).toBe(storageKey);
      stored = value;
    },
  };
}

describe("integridade dos dados operacionais", () => {
  it("usa o dia de São Paulo e valida datas de calendário", () => {
    const instant = new Date("2026-07-15T01:00:00Z");
    expect(date(0, instant)).toBe("2026-07-14");
    expect(date(1, instant)).toBe("2026-07-15");
    expect(validDate("2026-02-30")).toBe(false);
    expect(validDate("2028-02-29")).toBe(true);
  });

  it("rejeita conclusão com pré-requisito transitivo e reabertura incompatível", () => {
    const data = seed();
    const root = {
      ...data.tasks[0],
      owner: "Alex Morgan",
      status: "Completed",
      resolution: "Entrega validada",
    };
    data.tasks[1] = { ...data.tasks[1], status: "Completed", dependency: "t2" };
    expect(() => saveTask(data, root)).toThrow("pré-requisitos");
    data.tasks[2] = { ...data.tasks[2], status: "Completed" };
    const saved = saveTask(data, root);
    expect(saved.tasks[0].status).toBe("Completed");
    expect(() =>
      saveTask(saved, { ...saved.tasks[2], status: "Pending" }),
    ).toThrow("tarefa concluída");
    expect(() =>
      saveTask(data, { ...data.tasks[2], dependency: "t0" }),
    ).toThrow("ciclo");
  });

  it("valida nome e data antes de editar e mantém a ordem das tarefas", () => {
    const data = seed();
    expect(() => saveClient(data, { ...data.clients[0], name: "  " })).toThrow(
      "Revise o nome",
    );
    expect(() =>
      saveTask(data, { ...data.tasks[0], due: "2026-02-31" }),
    ).toThrow("datas");
    const saved = saveTask(data, {
      ...data.tasks[0],
      title: "  Tarefa revisada  ",
    });
    expect(saved.tasks[0].title).toBe("Tarefa revisada");
    expect(saved.activity[0]).toContain("Tarefa revisada");
  });

  it("blocks new open work at capacity while allowing existing work to be updated", () => {
    const data = seed();
    expect(() => saveTask(data, { ...data.tasks[0], owner: "Alex Morgan" }))
      .toThrow("já atingiu o limite");
    const existing = data.tasks.find((task) => task.owner === "Alex Morgan" && task.status !== "Completed")!;
    expect(saveTask(data, { ...existing, title: "Record next action" }).tasks)
      .toContainEqual(expect.objectContaining({ id: existing.id, title: "Record next action" }));
  });

  it("impede sobrescrita de dados corrompidos ou alterados em outra aba", () => {
    const data = seed();
    const broken = memory("{ inválido");
    expect(loadWorkspace(broken).warning).toContain("não puderam");
    expect(() => persistWorkspace(broken, data, data)).toThrow("restaurados");
    expect(broken.getItem()).toBe("{ inválido");
    const storage = memory(JSON.stringify(data));
    const edited = saveClient(data, {
      ...data.clients[0],
      name: "Unidade atualizada",
    });
    persistWorkspace(storage, data, edited);
    expect(() => persistWorkspace(storage, data, data)).toThrow("outra aba");
    expect(loadWorkspace(storage).data.clients[0].name).toBe(
      "Unidade atualizada",
    );
    persistWorkspace(broken, data, edited, true);
    expect(loadWorkspace(broken).warning).toBe("");
  });
});
