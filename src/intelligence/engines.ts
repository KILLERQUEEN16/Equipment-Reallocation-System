import { riskScale, riskSeverity } from "./scoring";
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
  recordId?: string;
  recordKind?: "task" | "client";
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
      const prerequisiteDue = blockers.reduce(
        (last, step) => (step.due > last ? step.due : last),
        "",
      );
      const delayLowerBound = prerequisiteDue
        ? Math.max(0, daysBetween(task.due, prerequisiteDue))
        : 0;
      const conflict = blockers.some((step) => step.due >= task.due);
      const sameDay = task.owner
        ? (slots.get(JSON.stringify([task.owner, task.due])) ?? 0)
        : 0;
      return {
        task,
        remaining,
        blockers,
        conflict,
        prerequisiteDue,
        delayLowerBound,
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
        {
          client,
          delayed,
          renewal,
          renewalRisk,
          health,
          commitments: work.length,
          unresolved: work.filter(
            (item) =>
              item.remaining < 0 ||
              item.blockers.length ||
              item.task.status === "Blocked" ||
              !item.task.owner,
          ).length,
          completed: tasks.filter(
            (task) => task.client === client.id && closed(task),
          ).length,
        },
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
        factor: "deadline",
        points:
          remaining < 0 ? 35 : remaining <= 3 ? 25 : remaining <= 7 ? 15 : 0,
        text: daysLabel(remaining),
      },
      {
        factor: "priority",
        points:
          task.priority === "High" ? 15 : task.priority === "Medium" ? 8 : 0,
        text: `prioridade ${({ High: "alta", Medium: "média", Low: "baixa" } as Record<string, string>)[task.priority] ?? label(task.priority).toLowerCase()}`,
      },
      {
        factor: "dependency",
        points: blockers.length || task.status === "Blocked" ? 20 : 0,
        text: blockers.length
          ? `${number(blockers.length)} ${blockers.length === 1 ? "pré-requisito pendente" : "pré-requisitos pendentes"}`
          : "tarefa bloqueada",
      },
      {
        factor: "ownership",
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
        factor: "client",
        points: client ? Math.round((100 - client.health) / 5) : 20,
        text: client
          ? `saúde do cliente ${client.health}/100`
          : "cliente não localizado",
      },
      {
        factor: "conflict",
        points: problem ? 30 : conflict ? 15 : sameDay >= 3 ? 10 : 0,
        text:
          problem ||
          (conflict
            ? "pré-requisito vence na mesma data ou depois da tarefa"
            : `${number(sameDay)} tarefas do responsável com o mesmo prazo`),
      },
    ].filter((factor) => factor.points > 0);
    const rawScore = factors.reduce((sum, factor) => sum + factor.points, 0);
    const score = riskScale(rawScore);
    const severity: Severity = riskSeverity(score);
    return {
      ...item,
      client,
      score,
      rawScore,
      factors,
      severity,
      evidence:
        factors.map((f) => `${f.text} (+${f.points})`).join(" · ") ||
        "Sem fatores de risco com pontuação",
    };
  });
}

export interface Candidate {
  owner: string;
  open: number;
  reserved: number;
  projectedOpen: number;
  sameDay: number;
  completedSameKind: number;
  weight: number;
}

export function nexus(
  data: Data,
  assessments: ReturnType<typeof sentinel>,
  excludedTaskIds: ReadonlySet<string> = new Set(),
) {
  const open = data.tasks.filter((task) => !closed(task));
  const load = new Map(
    owners.map((owner) => [
      owner,
      open.filter((task) => task.owner === owner).length,
    ]),
  );
  const reservations = new Map<string, number>();
  const reservedDates = new Map<string, number>();
  const ranked = [...assessments].sort(
    (a, b) =>
      b.rawScore - a.rawScore ||
      a.remaining - b.remaining ||
      a.task.id.localeCompare(b.task.id),
  );
  return ranked.map((item) => {
    const ownerLoad = load.get(item.task.owner) ?? 0;
    const needsOwner = !load.has(item.task.owner) || ownerLoad > capacity;
    const candidates: Candidate[] =
      needsOwner &&
      !excludedTaskIds.has(item.task.id) &&
      !item.problem &&
      item.client &&
      item.remaining <= 7
        ? owners
            .filter((owner) => owner !== item.task.owner)
            .flatMap((owner) => {
              const actual = load.get(owner) ?? 0;
              const reserved = reservations.get(owner) ?? 0;
              if (actual + reserved >= capacity) return [];
              const dayKey = JSON.stringify([owner, item.task.due]);
              const sameDay =
                open.filter(
                  (task) => task.owner === owner && task.due === item.task.due,
                ).length + (reservedDates.get(dayKey) ?? 0);
              const completedSameKind = data.tasks.filter(
                (task) =>
                  closed(task) &&
                  task.owner === owner &&
                  (task.kind || "Onboarding") ===
                    (item.task.kind || "Onboarding"),
              ).length;
              return [
                {
                  owner,
                  open: actual,
                  reserved,
                  sameDay,
                  completedSameKind,
                  projectedOpen: actual + reserved + 1,
                  weight:
                    (actual + reserved) * 3 +
                    sameDay * 5 -
                    Math.min(completedSameKind, 3),
                },
              ];
            })
            .sort(
              (a, b) =>
                a.weight - b.weight ||
                a.projectedOpen - b.projectedOpen ||
                owners.indexOf(a.owner) - owners.indexOf(b.owner),
            )
        : [];
    const candidate = candidates[0];
    if (candidate) {
      const key = JSON.stringify([candidate.owner, item.task.due]);
      reservations.set(candidate.owner, candidate.reserved + 1);
      reservedDates.set(key, (reservedDates.get(key) ?? 0) + 1);
    }
    return {
      ...item,
      ownerLoad,
      needsOwner,
      candidate,
      alternatives: candidates.slice(1, 3),
    };
  });
}

export function validateAssignments(
  data: Data,
  assignments: ReadonlyArray<{ taskId: string; owner: string }>,
) {
  const ids = new Set(assignments.map((item) => item.taskId));
  if (ids.size !== assignments.length)
    throw Error("Uma tarefa só pode receber uma atribuição por decisão.");
  const paths = dependencyPaths(data.tasks);
  const loads = new Map<string, number>();
  for (const task of data.tasks.filter((task) => !closed(task)))
    loads.set(task.owner, (loads.get(task.owner) ?? 0) + 1);
  for (const item of assignments) {
    const task = data.tasks.find((task) => task.id === item.taskId);
    if (
      !task ||
      closed(task) ||
      paths.get(item.taskId)?.problem ||
      !owners.includes(item.owner)
    )
      throw Error(
        "A atribuição contém tarefa, dependência ou responsável inválido.",
      );
    loads.set(item.owner, (loads.get(item.owner) ?? 0) + 1);
    loads.set(task.owner, (loads.get(task.owner) ?? 0) - 1);
  }
  if (assignments.some((item) => (loads.get(item.owner) ?? 0) > capacity))
    throw Error("O conjunto de atribuições excede a capacidade da equipe.");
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
        recordId: task.id,
        recordKind: "task",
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

/** A reschedule must keep the selected delivery after every unresolved prerequisite. */
export function validateRecoverySchedule(
  data: Data,
  rescheduled: readonly string[],
  today: string,
) {
  if (!rescheduled.length) return;
  const paths = dependencyPaths(data.tasks);
  for (const id of rescheduled) {
    const task = data.tasks.find((row) => row.id === id);
    const chain = paths.get(id);
    if (
      !task ||
      !chain ||
      chain.problem ||
      !validDate(task.due) ||
      task.due < today ||
      chain.path.some((step) => !closed(step) && step.due >= task.due)
    ) {
      throw Error("O novo prazo deve vir depois dos pré-requisitos pendentes.");
    }
  }
}
