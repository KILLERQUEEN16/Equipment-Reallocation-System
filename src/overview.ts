import { consolidateIncidents, executiveCases } from "./intelligence/incidents";
import { dateLabel, number } from "./locale";
import { date, metrics, type Data, type Task } from "./model";
import { type evaluate, type Level } from "./intelligence/core";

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
  const incidents = consolidateIncidents(data, report);
  return {
    counts: metrics(data, report.today),
    alerts: incidents,
    priorities: incidents,
  };
}

export function operationalBriefing(data: Data, report: Report, level: Level) {
  const { counts, priorities } = operationalOverview(data, report);
  const headline = `${number(counts.open)} tarefas em aberto, ${number(counts.overdue)} vencidas e ${number(counts.upcoming)} com prazo nos próximos 7 dias.`;
  const signals = executiveCases(priorities, level);
  return [
    "LAZARUS UL-001 — RESUMO OPERACIONAL",
    `${dateLabel(report.today || date())} · Dados de demonstração`,
    headline,
    "PRIORIDADES DA OPERAÇÃO",
    signals,
  ].join("\n\n");
}
