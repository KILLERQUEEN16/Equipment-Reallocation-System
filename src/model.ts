import { dependencyPaths } from "./dependencies";
import {
  dateLabel,
  demoMilestones,
  demoNotes,
  demoTitles,
  label,
  number,
} from "./locale";
export const owners = [
  "Alex Morgan",
  "Jamie Chen",
  "Sam Rivera",
  "Taylor Brooks",
  "Jordan Lee",
  "Casey Patel",
  "Riley Adams",
  "Morgan Ellis",
  "Avery Kim",
  "Drew Wilson",
  "Cameron Scott",
  "Quinn Garcia",
  "Reese Turner",
  "Parker Davis",
  "Skyler James",
];
export const workTypes = [
  "Onboarding",
  "Renewal",
  "Campaign",
  "Deliverable",
  "Follow-up",
];
export const capacity = 8;
export const stages = ["New", "Onboarding", "Active", "Renewal", "At Risk"];
export const statuses = ["Pending", "In Progress", "Blocked", "Completed"];
export interface Client {
  id: string;
  name: string;
  owner: string;
  stage: string;
  milestone: string;
  renewal: string;
  risk: string;
  notes: string;
}
export interface Task {
  id: string;
  title: string;
  owner: string;
  client: string;
  due: string;
  priority: string;
  status: string;
  dependency: string;
  classification: string;
  kind?: string;
  resolution?: string;
}
export interface Data {
  clients: Client[];
  tasks: Task[];
  activity: string[];
}
const operationalCalendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export function date(offset = 0, instant = new Date()) {
  const parts = operationalCalendar.formatToParts(instant);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  return new Date(Date.UTC(year, month - 1, day + offset))
    .toISOString()
    .slice(0, 10);
}
export function validDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
export function seed(): Data {
  const venues = [
    "Skybound Trampoline Park",
    "Lucky Lane Bowling Center",
    "Starlight Roller Rink",
    "WonderWorks Family Entertainment Center",
  ];
  const towns = [
    "Brookfield",
    "Cedar Grove",
    "Fairview",
    "Lakewood",
    "Maple Ridge",
    "Northgate",
    "Oak Valley",
    "Pinecrest",
    "Riverside",
    "Silver Springs",
    "Westhaven",
    "Willow Creek",
    "Briarwood",
    "Eastport",
    "Greenfield",
    "Hillcrest",
    "Kingsford",
    "Meadowbrook",
    "Redwood",
    "Summit",
  ];
  const clients = Array.from({ length: 320 }, (_, i) => ({
    id: `c${i}`,
    name:
      i < 4
        ? venues[i]
        : `${venues[i % 4]} · ${towns[Math.floor(i / 4) % 20]} ${Math.floor(i / 80) + 1}`,
    owner: owners[i % 15],
    stage:
      i < 12
        ? "Onboarding"
        : i % 19 === 0
          ? "At Risk"
          : i % 17 === 0
            ? "Renewal"
            : "Active",
    milestone:
      i < 12
        ? demoMilestones["Approve venue assets and launch onboarding"]
        : demoMilestones["Monthly campaign review and venue follow-up"],
    renewal: date(i % 17 === 0 ? 7 + (i % 20) : 45 + (i % 180)),
    risk: i === 0 || i % 19 === 0 ? "High" : "Low",
    notes: demoNotes,
  }));
  const titles = Object.values(demoTitles);
  const tasks = Array.from({ length: 120 }, (_, i) => ({
    id: `t${i}`,
    title:
      titles[i < 40 ? i % 4 : i % 8] +
      (i >= 8 ? " · " + clients[i < 40 ? Math.floor(i / 4) : i + 4].name : ""),
    owner: i === 0 ? "" : i > 3 && i % 6 === 0 ? owners[0] : owners[i % 15],
    client: i < 40 ? `c${Math.floor(i / 4)}` : `c${i + 4}`,
    due: date(i === 0 ? -3 : i === 1 ? -1 : i < 4 ? 5 : (i % 18) - 2),
    priority: i % 3 === 0 ? "High" : i % 3 === 1 ? "Medium" : "Low",
    status:
      i === 0
        ? "Blocked"
        : i < 4
          ? "Pending"
          : i % 5 === 0
            ? "Completed"
            : i % 11 === 0
              ? "Blocked"
              : i % 3 === 0
                ? "In Progress"
                : "Pending",
    dependency: i === 0 ? "t1" : "",
    classification: i % 4 === 0 ? "External" : "Internal",
    kind:
      i < 40 ? "Onboarding" : i % 8 < 4 ? "Onboarding" : workTypes[(i % 8) - 3],
    resolution: "",
  }));
  return {
    clients,
    tasks,
    activity: [
      `${new Date().toISOString()} | Demonstração iniciada com 320 unidades fictícias, 15 integrantes e 120 tarefas.`,
    ],
  };
}
export function taskAudit(
  before: Task | undefined,
  after: Task,
  clients: Client[],
) {
  const changes: string[] = [];
  if (!before) changes.push("Tarefa criada");
  for (const [field, fieldLabel] of [
    ["owner", "Responsável"],
    ["status", "Situação"],
    ["due", "Prazo"],
    ["dependency", "Dependência"],
    ["kind", "Tipo de tarefa"],
    ["priority", "Prioridade"],
    ["client", "Cliente"],
    ["classification", "Classificação"],
    ["title", "Título"],
  ] as const) {
    if (before?.[field] !== after[field])
      changes.push(
        `${fieldLabel}: ${label(dateLabel(before?.[field] || "Não definido"))} → ${label(dateLabel(after[field] || "Não definido"))}`,
      );
  }
  if (
    after.resolution !== before?.resolution &&
    (after.resolution || before?.resolution)
  )
    changes.push(`Resolução: ${after.resolution || "Removida"}`);
  if (!changes.length) changes.push("Detalhes atualizados");
  return `${new Date().toISOString()} | ${clients.find((c) => c.id === after.client)?.name || after.client} | ${after.title} [${after.id}] | ${changes.join("; ")} | Responsável pela execução: ${after.owner || "Sem responsável"}`;
}
export function progress(d: Data, id: string) {
  const tasks = d.tasks.filter(
    (t) => t.client === id && (!t.kind || t.kind === "Onboarding"),
  );
  return tasks.length
    ? Math.round(
        (tasks.filter((t) => t.status === "Completed").length / tasks.length) *
          100,
      )
    : 0;
}
export function metrics(d: Data) {
  const open = d.tasks.filter((t) => t.status !== "Completed");
  return {
    active: d.clients.filter((c) => c.stage === "Active").length,
    open: open.length,
    overdue: open.filter((t) => t.due < date()).length,
    upcoming: open.filter((t) => t.due >= date() && t.due <= date(7)).length,
  };
}
export interface Alert {
  id: string;
  kind: "task" | "client";
  target: string;
  title: string;
  cause: string;
  action: string;
  severity: string;
}
export function risks(d: Data): Alert[] {
  const a: Alert[] = [];
  const paths = dependencyPaths(d.tasks);
  for (const t of d.tasks.filter((t) => t.status !== "Completed")) {
    const add = (
      key: string,
      title: string,
      cause: string,
      action: string,
      severity = "High",
    ) =>
      a.push({
        id: t.id + key,
        kind: "task",
        target: t.id,
        title,
        cause,
        action,
        severity,
      });
    if (t.due < date())
      add(
        "late",
        "Entrega vencida",
        `${t.title} venceu em ${dateLabel(t.due)}.`,
        t.owner
          ? `Fale com ${t.owner}, resolva os pré-requisitos e registre o desfecho.`
          : "Defina um responsável, resolva os pré-requisitos e combine um novo prazo.",
      );
    else if (t.due <= date(3))
      add(
        "soon",
        "Prazo próximo",
        `${t.title} vence em ${dateLabel(t.due)}.`,
        "Confirme o andamento com o responsável.",
        "Medium",
      );
    if (!t.owner)
      add(
        "owner",
        "Tarefa sem responsável",
        `${t.title} está sem responsável.`,
        "Defina um responsável na equipe.",
      );
    if (
      t.status === "Blocked" ||
      paths.get(t.id)?.path.some((step) => step.status !== "Completed") ||
      paths.get(t.id)?.problem
    )
      add(
        "block",
        "Dependência pendente",
        `${t.title} depende da resolução de um bloqueio.`,
        "Conclua o pré-requisito antes de retomar a tarefa.",
      );
  }
  for (const c of d.clients) {
    if (
      c.stage === "Onboarding" &&
      d.tasks.some(
        (t) =>
          t.client === c.id &&
          t.status !== "Completed" &&
          (!t.kind || t.kind === "Onboarding") &&
          t.due < date(),
      )
    )
      a.push({
        id: c.id + "delay",
        kind: "client",
        target: c.id,
        title: "Implantação atrasada",
        cause: `${c.name} tem tarefas de implantação vencidas.`,
        action: "Revise as tarefas vencidas e ajuste o prazo de transição.",
        severity: "High",
      });
    if (c.renewal >= date() && c.renewal <= date(30))
      a.push({
        id: c.id + "renew",
        kind: "client",
        target: c.id,
        title: "Renovação próxima",
        cause: `${c.name} tem renovação em ${dateLabel(c.renewal)}.`,
        action: "Agende uma conversa sobre a renovação com o responsável.",
        severity: "Medium",
      });
  }
  for (const o of owners) {
    const n = d.tasks.filter(
      (t) => t.owner === o && t.status !== "Completed",
    ).length;
    if (n > capacity) {
      const t = d.tasks.find((t) => t.owner === o && t.status !== "Completed")!;
      a.push({
        id: o,
        kind: "task",
        target: t.id,
        title: "Equipe acima da capacidade",
        cause: `${o} tem ${number(n)} tarefas em aberto para uma capacidade de ${number(capacity)}.`,
        action: "Revise as atribuições e redistribua as prioridades.",
        severity: "Medium",
      });
    }
  }
  return a;
}
export function briefing(d: Data) {
  return `LAZARUS UL-001 — RESUMO OPERACIONAL\n${dateLabel(date())} · Dados fictícios de demonstração\n\n${metrics(d).open} tarefas em aberto · ${metrics(d).overdue} vencidas\n\nPRIORIDADES E AÇÕES RECOMENDADAS\n${risks(
    d,
  )
    .slice(0, 8)
    .map((a) => `• ${a.title}: ${a.cause} Próxima ação: ${a.action}`)
    .join("\n")}\n\nPRAZOS CRÍTICOS\n${d.tasks
    .filter((t) => t.status !== "Completed")
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 5)
    .map(
      (t) =>
        `• ${dateLabel(t.due)}: ${t.title} — ${t.owner || "Definir responsável"}`,
    )
    .join("\n")}\n\nACOMPANHAMENTO DE CLIENTES\n${d.clients
    .filter((c) => c.risk === "High" || c.stage === "Renewal")
    .map((c) => `• Fale com ${c.owner} sobre ${c.name}: ${c.milestone}.`)
    .join("\n")}\n\nResumo calculado por regras operacionais.`;
}
export function validate(v: unknown): v is Data {
  if (!v || typeof v !== "object") return false;
  const d = v as Data;
  return (
    Array.isArray(d.clients) &&
    Array.isArray(d.tasks) &&
    Array.isArray(d.activity) &&
    d.activity.every((x) => typeof x === "string") &&
    d.clients.every(
      (c) =>
        c &&
        [
          "id",
          "name",
          "owner",
          "stage",
          "milestone",
          "renewal",
          "risk",
          "notes",
        ].every(
          (k) =>
            typeof (c as unknown as Record<string, unknown>)[k] === "string",
        ) &&
        c.id.trim() &&
        c.name.trim() &&
        stages.includes(c.stage) &&
        ["Low", "Medium", "High"].includes(c.risk) &&
        validDate(c.renewal),
    ) &&
    new Set(d.clients.map((c) => c.id)).size === d.clients.length &&
    new Set(d.tasks.map((t) => t?.id)).size === d.tasks.length &&
    d.tasks.every(
      (t) =>
        t &&
        [
          "id",
          "title",
          "owner",
          "client",
          "due",
          "priority",
          "status",
          "dependency",
          "classification",
        ].every(
          (k) =>
            typeof (t as unknown as Record<string, unknown>)[k] === "string",
        ) &&
        t.id.trim() &&
        t.title.trim() &&
        ["Low", "Medium", "High"].includes(t.priority) &&
        ["Internal", "External"].includes(t.classification) &&
        statuses.includes(t.status) &&
        (t.kind === undefined || workTypes.includes(t.kind)) &&
        (t.resolution === undefined || typeof t.resolution === "string") &&
        d.clients.some((c) => c.id === t.client) &&
        (!t.dependency ||
          d.tasks.some((x) => x.id === t.dependency && x.id !== t.id)) &&
        validDate(t.due),
    )
  );
}
export function csv(rows: object[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  return [
    keys,
    ...rows.map((r) =>
      keys.map((k) => String((r as Record<string, unknown>)[k] ?? "")),
    ),
  ]
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            (/^[=+@-]/.test(v) ? "'" : "") +
            v.replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
}
