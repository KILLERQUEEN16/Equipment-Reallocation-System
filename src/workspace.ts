import type { AuditEvent } from "./audit";
import {
  capacity,
  date,
  seed,
  taskAudit,
  type Client,
  type Data,
  type Task,
} from "./model";
import { dependencyPaths, validateBackup } from "./intelligence/engines";
import {
  demoTitles,
  demoMilestones,
  demoNotes,
  legacyDemoNotes,
} from "./locale";

export const storageKey = "lazarus-ul001-v1";
export function normalizeDemoText(data: Data): Data {
  return {
    ...data,
    clients: data.clients.map((client) =>
      /^c\d+$/.test(client.id)
        ? {
            ...client,
            notes: client.notes === legacyDemoNotes ? demoNotes : client.notes,
            milestone: Object.hasOwn(demoMilestones, client.milestone)
              ? demoMilestones[client.milestone]
              : client.milestone,
          }
        : client,
    ),
    tasks: data.tasks.map((task) => {
      if (!/^t\d+$/.test(task.id)) return task;
      const [name, ...rest] = task.title.split(" · ");
      return {
        ...task,
        title: [
          Object.hasOwn(demoTitles, name) ? demoTitles[name] : name,
          ...rest,
        ].join(" · "),
      };
    }),
  };
}

export function loadWorkspace(storage: Pick<Storage, "getItem">): {
  data: Data;
  warning: string;
} {
  try {
    const raw = storage.getItem(storageKey);
    if (raw === null) return { data: seed(), warning: "" };
    const value: unknown = JSON.parse(raw);
    if (validateBackup(value))
      return { data: normalizeDemoText(value), warning: "" };
  } catch {
    // Keep the original record in storage for recovery.
  }
  return {
    data: seed(),
    warning:
      "Os dados locais não puderam ser carregados. A demonstração está disponível para consulta. Restaure uma cópia válida para voltar a editar.",
  };
}

export function persistWorkspace(
  storage: Pick<Storage, "getItem" | "setItem">,
  before: Data,
  next: Data,
  replace = false,
) {
  if (!validateBackup(next))
    throw Error(
      "O conjunto de dados é inválido. Nenhuma alteração foi gravada.",
    );
  if (!replace) {
    const raw = storage.getItem(storageKey);
    if (raw !== null) {
      let previous: unknown;
      try {
        previous = JSON.parse(raw);
      } catch {
        throw Error(
          "Os dados locais precisam ser restaurados antes de editar.",
        );
      }
      if (
        !validateBackup(previous) ||
        JSON.stringify(normalizeDemoText(previous)) !== JSON.stringify(before)
      ) {
        throw Error(
          "Os dados locais mudaram em outra aba ou precisam de restauração. Recarregue antes de editar.",
        );
      }
    }
  }
  try {
    storage.setItem(storageKey, JSON.stringify(next));
  } catch {
    throw Error(
      "O navegador não conseguiu gravar os dados. Exporte uma cópia antes de sair.",
    );
  }
}

export function saveTask(data: Data, draft: Task, today = date()): Data {
  const task = {
    ...draft,
    title: draft.title.trim(),
    resolution: draft.resolution?.trim(),
  };
  const previous = data.tasks.find((item) => item.id === task.id);
  const tasks = previous
    ? data.tasks.map((item) => (item.id === task.id ? task : item))
    : [...data.tasks, task];
  const next = { ...data, tasks };
  const paths = dependencyPaths(tasks);
  const chain = paths.get(task.id);
  if (chain?.problem) throw Error(chain.problem);
  if (!validateBackup(next))
    throw Error(
      "Revise os campos obrigatórios, as datas e as referências da tarefa.",
    );
  const addsOpenWork =
    task.owner &&
    task.status !== "Completed" &&
    (previous?.owner !== task.owner || previous.status === "Completed");
  if (
    addsOpenWork &&
    data.tasks.filter(
      (item) =>
        item.id !== task.id && item.owner === task.owner && item.status !== "Completed",
    ).length >= capacity
  ) {
    throw Error(
      `Aviso de capacidade: ${task.owner} já atingiu o limite de ${capacity} tarefas em aberto.`,
    );
  }
  if (task.status === "Completed") {
    if (
      !task.owner ||
      chain?.path.some((item) => item.status !== "Completed")
    ) {
      throw Error(
        "Defina um responsável e conclua os pré-requisitos antes de concluir a tarefa.",
      );
    }
    if (
      previous?.status !== "Completed" &&
      task.due < today &&
      !task.resolution
    ) {
      throw Error("Registre a resolução antes de concluir uma tarefa vencida.");
    }
  }
  const affected = tasks.find(
    (item) =>
      item.id !== task.id &&
      item.status === "Completed" &&
      paths.get(item.id)?.path.some((step) => step.id === task.id) &&
      paths.get(item.id)?.path.some((step) => step.status !== "Completed"),
  );
  if (affected)
    throw Error(
      `A mudança deixaria pré-requisitos em aberto na tarefa concluída “${affected.title}”.`,
    );
  const at = new Date().toISOString();
  const event: AuditEvent = {
    id: `${at}:task:${task.id}:${data.activity.length}`,
    at,
    decision: "Task saved",
    record: {
      id: task.id,
      kind: "task",
      title: task.title,
      client:
        data.clients.find((client) => client.id === task.client)?.name ?? "",
    },
    before: previous
      ? { owner: previous.owner, due: previous.due, status: previous.status }
      : null,
    after: { owner: task.owner, due: task.due, status: task.status },
    evidence: [],
    dependencies: chain?.path.map((item) => item.id) ?? [],
    reason: task.resolution,
  };
  return {
    ...next,
    audit: [event, ...(data.audit ?? [])],
    activity: [
      `${taskAudit(previous, task, data.clients)} | audit:${event.id}`,
      ...data.activity,
    ],
  };
}

export function saveClient(data: Data, draft: Client): Data {
  const client = {
    ...draft,
    name: draft.name.trim(),
    milestone: draft.milestone.trim(),
    notes: draft.notes.trim(),
  };
  const previous = data.clients.find((item) => item.id === client.id);
  const clients = previous
    ? data.clients.map((item) => (item.id === client.id ? client : item))
    : [...data.clients, client];
  if (!validateBackup({ ...data, clients }))
    throw Error("Revise o nome, a etapa e a data de renovação do cliente.");
  const at = new Date().toISOString();
  const event: AuditEvent = {
    id: `${at}:client:${client.id}:${data.activity.length}`,
    at,
    decision: "Client saved",
    record: {
      id: client.id,
      kind: "client",
      title: client.name,
      client: client.name,
    },
    before: previous
      ? { owner: previous.owner, due: previous.renewal, status: previous.stage }
      : null,
    after: { owner: client.owner, due: client.renewal, status: client.stage },
    evidence: [],
    dependencies: [],
  };
  return {
    ...data,
    clients,
    audit: [event, ...(data.audit ?? [])],
    activity: [
      `${new Date().toISOString()} | ${previous ? "Cliente atualizado" : "Cliente criado"}: ${client.name} [${client.id}] | Responsável: ${client.owner || "Sem responsável"} | audit:${event.id}`,
      ...data.activity,
    ],
  };
}
