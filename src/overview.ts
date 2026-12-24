import { dateLabel, number } from "./locale";
import { date, metrics, risks, type Data, type Task } from "./model";
import {
  intelligenceBriefing,
  type evaluate,
  type Level,
} from "./intelligence/core";

export type TaskWindow = "Open" | "Overdue" | "Upcoming";
export const taskWindows: Record<TaskWindow, string> = {
  Open: "Em aberto",
  Overdue: "Vencidas",
  Upcoming: "Próximos 7 dias",
};

export function matchesTaskWindow(task: Task, filter: string, today: string) {
  if (filter === "All") return true;
  if (filter === "Open") return task.status !== "Completed";
  if (filter === "Overdue")
    return task.status !== "Completed" && task.due < today;
  if (filter === "Upcoming") {
    const days = (Date.parse(task.due) - Date.parse(today)) / 86_400_000;
    return task.status !== "Completed" && days >= 0 && days <= 7;
  }
  return task.status === filter;
}

type Report = ReturnType<typeof evaluate>;

export function operationalOverview(data: Data, report: Report) {
  const scores = new Map(
    report.ranked.map((item) => [item.task.id, item.score]),
  );
  const alerts = risks(data, report.today).sort(
    (a, b) =>
      Number(b.severity === "High") - Number(a.severity === "High") ||
      (scores.get(b.target) ?? 0) - (scores.get(a.target) ?? 0),
  );
  const seen = new Set<string>();
  const priorities = alerts.filter((alert) => {
    const key = `${alert.kind}:${alert.target}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { counts: metrics(data, report.today), alerts, priorities };
}

export function operationalBriefing(data: Data, report: Report, level: Level) {
  const { counts, priorities } = operationalOverview(data, report);
  const headline = `${number(counts.open)} tarefas em aberto, ${number(counts.overdue)} vencidas e ${number(counts.upcoming)} com prazo nos próximos 7 dias.`;
  const signals = priorities
    .slice(0, 8)
    .map(
      (alert) =>
        `• ${alert.title}: ${alert.cause}${level > 0 ? ` Próxima ação: ${alert.action}` : ""}`,
    )
    .join("\n");
  return [
    "LAZARUS UL-001 — RESUMO OPERACIONAL",
    `${dateLabel(report.today || date())} · Dados de demonstração`,
    headline,
    "PRIORIDADES DA OPERAÇÃO",
    signals || "Nenhum alerta operacional ativo.",
    ...(level > 0
      ? [
          "ACOMPANHAMENTO DE CLIENTES",
          data.clients
            .filter(
              (client) => client.risk === "High" || client.stage === "Renewal",
            )
            .slice(0, 8)
            .map(
              (client) =>
                `• ${client.name}: ${client.milestone || "Confirme o próximo marco."} · ${client.owner || "Sem responsável"}`,
            )
            .join("\n") || "Nenhum cliente para acompanhamento neste filtro.",
        ]
      : []),
    "AVALIAÇÃO DOS NÚCLEOS",
    intelligenceBriefing(report, level),
  ].join("\n\n");
}
