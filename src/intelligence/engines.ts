import { dependencyPaths } from "../dependencies";
export { dependencyPaths } from "../dependencies";
import { daysLabel, label, number } from "../locale";
import {
  capacity,
  owners,
  validDate,
  validate,
  type Client,
  type Data,
  type Task,
} from "../model";

export type Severity = "Critical" | "High" | "Watch" | "Info";
export interface Finding {
  subject: string;
  severity: Severity;
  evidence: string;
  action: string;
}
export const closed = (task: Task) => task.status === "Completed";
export const daysBetween = (from: string, to: string) =>
  (Date.parse(to) - Date.parse(from)) / 86_400_000;

export function chronos(
  data: Data,
  today: string,
  paths: ReturnType<typeof dependencyPaths>,
) {
  const slots = new Map<string, number>();
  const open = data.tasks.filter((task) => !closed(task));
  const loads = new Map<string, number>();
  for (const task of open) {
    const key = JSON.stringify([task.owner, task.due]);
    slots.set(key, (slots.get(key) ?? 0) + 1);
    loads.set(task.owner, (loads.get(task.owner) ?? 0) + 1);
  }
  return open
    .map((task) => {
      const remaining = daysBetween(today, task.due);
      const chain = paths.get(task.id)!;
      const blockers = chain.path.filter((step) => !closed(step));
      const conflict = blockers.some((step) => step.due >= task.due);
      const sameDay = task.owner
        ? (slots.get(JSON.stringify([task.owner, task.due])) ?? 0)
        : 0;
      return {
        task,
        remaining,
        blockers,
        conflict,
        sameDay,
        ownerLoad: task.owner ? (loads.get(task.owner) ?? 0) : 0,
        ...chain,
      };
    })
    .sort(
      (a, b) => a.remaining - b.remaining || a.task.id.localeCompare(b.task.id),
    );
}

export function atlas(
  clients: Client[],
  deadlines: ReturnType<typeof chronos>,
  today: string,
  tasks: Task[] = [],
) {
  return new Map(
    clients.map((client) => {
      const work = deadlines.filter((item) => item.task.client === client.id);
      const delayed = work.filter(
        (item) =>
          item.remaining < 0 &&
          (!item.task.kind || item.task.kind === "Onboarding"),
      ).length;
      const renewal = daysBetween(today, client.renewal);
      const completedRenewal = tasks.some(
        (task) =>
          task.client === client.id &&
          task.kind === "Renewal" &&
          closed(task) &&
          owners.includes(task.owner) &&
          daysBetween(task.due, client.renewal) >= 0 &&
          daysBetween(task.due, client.renewal) <= 30,
      );
      const renewalWork =
        completedRenewal ||
        work.some(
          (item) =>
            item.task.kind === "Renewal" &&
            item.task.status !== "Blocked" &&
            owners.includes(item.task.owner) &&
            item.remaining >= 0 &&
            item.task.due <= client.renewal &&
            !item.problem &&
            !item.blockers.length,
        );
      const renewalRisk =
        renewal < 0 ? 30 : renewal <= 30 && !renewalWork ? 20 : 0;
      const health = Math.max(
        0,
        100 -
          Math.min(45, delayed * 15) -
          renewalRisk -
          (client.risk === "High" || client.stage === "At Risk"
            ? 20
            : client.risk === "Medium"
              ? 10
              : 0),
      );
      return [
        client.id,
        { client, delayed, renewal, renewalRisk, health },
      ] as const;
    }),
  );
}

export function sentinel(
  deadlines: ReturnType<typeof chronos>,
  clients: ReturnType<typeof atlas>,
) {
  return deadlines.map((item) => {
    const { task, remaining, blockers, conflict, sameDay, problem, ownerLoad } =
      item;
    const client = clients.get(task.client);
    const factors = [
      {
        points:
          remaining < 0 ? 35 : remaining <= 3 ? 25 : remaining <= 7 ? 15 : 0,
        text: daysLabel(remaining),
      },
      {
        points:
          task.priority === "High" ? 15 : task.priority === "Medium" ? 8 : 0,
        text: `prioridade ${label(task.priority).toLowerCase()}`,
      },
      {
        points: blockers.length || task.status === "Blocked" ? 20 : 0,
        text: blockers.length
          ? `${number(blockers.length)} pré-requisitos pendentes`
          : "tarefa bloqueada",
      },
      {
        points: owners.includes(task.owner)
          ? ownerLoad > capacity
            ? 15
            : 0
          : 20,
        text: owners.includes(task.owner)
          ? `carga do responsável ${ownerLoad}/${capacity}`
          : "sem responsável",
      },
      {
        points: client ? Math.round((100 - client.health) / 5) : 20,
        text: client
          ? `saúde do cliente ${client.health}/100`
          : "cliente não localizado",
      },
      {
        points: problem ? 30 : conflict ? 15 : sameDay >= 3 ? 10 : 0,
        text:
          problem ||
          (conflict
            ? "pré-requisito vence na mesma data ou depois da tarefa"
            : `${number(sameDay)} tarefas do responsável com o mesmo prazo`),
      },
    ].filter((factor) => factor.points > 0);
    const score = Math.min(
      100,
      factors.reduce((sum, factor) => sum + factor.points, 0),
    );
    const severity: Severity =
      score >= 75
        ? "Critical"
        : score >= 50
          ? "High"
          : score >= 25
            ? "Watch"
            : "Info";
    return {
      ...item,
      client,
      score,
      severity,
      evidence:
        factors.map((f) => `${f.text} (+${f.points})`).join(" · ") ||
        "Sem fatores de risco com pontuação",
    };
  });
}

export function nexus(data: Data, assessments: ReturnType<typeof sentinel>) {
  const load = new Map(owners.map((owner) => [owner, 0]));
  for (const task of data.tasks)
    if (!closed(task) && load.has(task.owner))
      load.set(task.owner, load.get(task.owner)! + 1);
  return assessments
    .map((item) => {
      const ownerLoad = load.get(item.task.owner) ?? 0;
      const needsOwner = !load.has(item.task.owner) || ownerLoad > capacity;
      const candidates = owners
        .filter(
          (owner) => owner !== item.task.owner && load.get(owner)! < capacity,
        )
        .map((owner) => {
          const sameDay = data.tasks.filter(
            (task) =>
              !closed(task) &&
              task.owner === owner &&
              task.due === item.task.due,
          ).length;
          const open = load.get(owner)!;
          return { owner, open, sameDay, weight: open * 3 + sameDay * 5 };
        })
        .sort(
          (a, b) =>
            a.weight - b.weight ||
            a.open - b.open ||
            owners.indexOf(a.owner) - owners.indexOf(b.owner),
        );
      return {
        ...item,
        ownerLoad,
        needsOwner,
        candidate: needsOwner ? candidates[0] : undefined,
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.remaining - b.remaining ||
        a.task.id.localeCompare(b.task.id),
    );
}

export function aegis(data: Data, paths: ReturnType<typeof dependencyPaths>) {
  const findings: Finding[] = [];
  const clientIds = new Set(data.clients.map((client) => client.id));
  for (const task of data.tasks) {
    const chain = paths.get(task.id)!;
    const issues = [
      chain.problem,
      !clientIds.has(task.client) ? "Cliente não localizado" : "",
      task.owner && !owners.includes(task.owner)
        ? "Responsável fora da equipe cadastrada"
        : "",
      closed(task) && (!task.owner || chain.path.some((step) => !closed(step)))
        ? "Tarefa concluída sem responsável ou com pré-requisito pendente"
        : "",
      !validDate(task.due) ? "Prazo inválido" : "",
    ].filter(Boolean);
    if (issues.length)
      findings.push({
        subject: task.title,
        severity: "High",
        evidence: issues.join(" · "),
        action: "Revise o registro e corrija os campos inconsistentes.",
      });
  }
  return findings;
}

export function validateBackup(value: unknown): value is Data {
  return (
    validate(value) &&
    [...dependencyPaths(value.tasks).values()].every((path) => !path.problem)
  );
}
