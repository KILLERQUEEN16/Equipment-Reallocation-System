import { describe, expect, it } from "vitest";
import { owners, seed, type Client, type Data, type Task } from "../model";
import {
  atlas,
  chronos,
  dependencyPaths,
  sentinel,
  nexus,
  aegis,
} from "./engines";

const today = "2026-07-01";
const seedData = seed();
const client: Client = {
  ...seedData.clients[0],
  stage: "Active",
  risk: "Low",
  renewal: "2026-07-15",
};
const renewal: Task = {
  ...seedData.tasks[0],
  status: "Pending",
  priority: "High",
  owner: owners[0],
  kind: "Renewal",
  dependency: "",
  due: "2026-07-03",
};
function dataWith(tasks: Task[]): Data {
  return { clients: [client], tasks, activity: [] };
}

describe("núcleos operacionais isolados", () => {
  it("ATLAS distingue renovação concluída de tarefa bloqueada ou de ciclo anterior", () => {
    const assess = (task: Task) => {
      const data = dataWith([task]);
      const dates = chronos(data, today, dependencyPaths(data.tasks));
      return atlas(data.clients, dates, today, data.tasks).get(client.id)!
        .renewalRisk;
    };
    expect(assess({ ...renewal, status: "Blocked" })).toBe(20);
    expect(assess({ ...renewal, status: "Completed", due: "2026-05-01" })).toBe(
      20,
    );
    expect(assess({ ...renewal, status: "Completed", due: "2026-06-30" })).toBe(
      0,
    );
    expect(assess(renewal)).toBe(0);
  });

  it("CHRONOS, SENTINEL, NEXUS e AEGIS concordam sobre dependência ausente e prioridade", () => {
    const broken = {
      ...renewal,
      owner: "",
      dependency: "prerequisito-inexistente",
    };
    const data = dataWith([broken]);
    const paths = dependencyPaths(data.tasks);
    const deadlines = chronos(data, today, paths);
    expect(deadlines[0]).toMatchObject({
      remaining: 2,
      problem: "Pré-requisito inexistente.",
    });
    const risk = sentinel(deadlines, atlas(data.clients, deadlines, today));
    expect(risk[0].rawScore).toBe(94);
    expect(risk[0].score).toBe(67);
    expect(risk[0].severity).toBe("High");
    expect(nexus(data, risk)[0].candidate).toBeUndefined();
    expect(aegis(data, paths)[0].evidence).toContain(
      "Pré-requisito inexistente.",
    );
  });
});
