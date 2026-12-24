import { number } from "../locale";
import { risks, type Data, type Alert } from "../model";
import type { evaluate, Level } from "./core";

type Report = ReturnType<typeof evaluate>;
export type Incident = Alert & {
  reasons: string[];
  score?: number;
  rawScore?: number;
};

export function consolidateIncidents(data: Data, report: Report): Incident[] {
  const groups = new Map<string, Alert[]>();
  for (const alert of risks(data, report.today)) {
    const key = `${alert.kind}:${alert.target}`;
    groups.set(key, [...(groups.get(key) ?? []), alert]);
  }
  const taskRisk = new Map(report.ranked.map((item) => [item.task.id, item]));
  const proposals = new Map(
    report.proposals.map((item) => [item.taskId, item]),
  );
  // A weighted critical case remains visible even if no legacy dashboard rule fired.
  for (const item of report.ranked.filter((item) => item.score >= 50)) {
    const key = `task:${item.task.id}`;
    if (!groups.has(key))
      groups.set(key, [
        {
          id: key,
          kind: "task",
          target: item.task.id,
          title: item.task.title,
          cause: item.evidence,
          action: "Revise os fatores antes de alterar a tarefa.",
          severity: "High",
        },
      ]);
  }
  return [...groups.entries()]
    .map(([id, items]) => {
      const primary = items[0];
      const risk =
        primary.kind === "task" ? taskRisk.get(primary.target) : undefined;
      const proposal =
        primary.kind === "task" ? proposals.get(primary.target) : undefined;
      return {
        ...primary,
        id,
        title: risk?.task.title ?? primary.title,
        severity:
          items.some((a) => a.severity === "High") || (risk && risk.score >= 50)
            ? "High"
            : "Medium",
        cause: items.map((a) => a.cause).join(" "),
        reasons: items.map((a) => a.title),
        score: risk?.score,
        rawScore: risk?.rawScore,
        action: proposal?.rationale ?? primary.action,
      };
    })
    .sort(
      (a, b) =>
        Number(b.severity === "High") - Number(a.severity === "High") ||
        (b.rawScore ?? 0) - (a.rawScore ?? 0) ||
        a.id.localeCompare(b.id),
    );
}

export function executiveCases(incidents: Incident[], level: Level) {
  const leading = incidents.slice(0, 3);
  return [
    `${number(incidents.length)} incidentes consolidados. ${number(incidents.filter((item) => item.severity === "High").length)} de prioridade alta.`,
    ...leading.map(
      (item, index) =>
        `${index + 1}. ${item.title}${item.score === undefined ? "" : ` · risco ${item.score}/100`}. ${item.cause}${level > 0 ? ` Ação: ${item.action}` : ""}`,
    ),
    ...(incidents.length > leading.length
      ? [
          `Outros ${number(incidents.length - leading.length)} incidentes na Central de riscos.`,
        ]
      : []),
  ].join("\n");
}
