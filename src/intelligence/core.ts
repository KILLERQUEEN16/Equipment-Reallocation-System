import { dateLabel, daysLabel, label, number } from "../locale";
import { capacity, date, taskAudit, type Data } from "../model";
import {
  aegis,
  atlas,
  chronos,
  dependencyPaths,
  nexus,
  sentinel,
  validateBackup,
  type Finding,
} from "./engines";

export type Level = 0 | 1 | 2;
export type EngineId =
  | "CORE-00"
  | "ATLAS-01"
  | "NEXUS-02"
  | "SENTINEL-03"
  | "ORACLE-04"
  | "AEGIS-05"
  | "CHRONOS-06";
export interface CoreEvent {
  engine: EngineId;
  topic: string;
  findings: Finding[];
  status: "Evaluated" | "Review needed" | "Unavailable";
}
export interface Intervention {
  taskId: string;
  title: string;
  client: string;
  from: string;
  owner: string;
  score: number;
  remaining: number;
  evidence: string;
  rationale: string;
  signature: string;
}

export function oracle(ranked: ReturnType<typeof nexus>): Intervention[] {
  return ranked.flatMap((r) => {
    if (
      !r.candidate ||
      !r.client ||
      r.problem ||
      !Number.isFinite(r.remaining) ||
      r.remaining > 7
    )
      return [];
    const evidence = `${r.client.client.name} · saúde ${r.client.health}/100 · ${daysLabel(r.remaining)} · ${r.evidence}`;
    const rationale = `Atribua a ${r.candidate.owner}, com ${r.candidate.open}/${capacity} tarefas em aberto e ${r.candidate.sameDay} com o mesmo prazo. ${
      r.blockers.length
        ? `Resolva ${[...r.blockers]
            .reverse()
            .map((t) => t.title)
            .join(" → ")} antes de concluir a tarefa.`
        : "Confirme o andamento com o responsável pelo cliente."
    }`;
    return [
      {
        taskId: r.task.id,
        title: r.task.title,
        client: r.client.client.name,
        from: r.task.owner,
        owner: r.candidate.owner,
        score: r.score,
        remaining: r.remaining,
        evidence,
        rationale,
        signature: JSON.stringify([
          r.task,
          r.client,
          r.path,
          r.candidate,
          r.score,
          r.remaining,
        ]),
      },
    ];
  });
}

export function evaluate(data: Data, today = date()) {
  const events: CoreEvent[] = [];
  function dispatch(
    engine: EngineId,
    topic: string,
    findings: Finding[],
    status: CoreEvent["status"] = "Evaluated",
  ) {
    events.push({ engine, topic, findings, status });
  }
  const paths = dependencyPaths(data.tasks);
  const deadlines = chronos(data, today, paths);
  dispatch(
    "CHRONOS-06",
    "Prazos e dependências",
    deadlines
      .filter((d) => d.remaining <= 7 || d.conflict || d.sameDay >= 3)
      .map((d) => ({
        subject: d.task.title,
        severity: d.remaining < 0 || d.conflict ? "High" : "Watch",
        evidence: `${daysLabel(d.remaining)} · prazo ${dateLabel(d.task.due)}${
          d.path.length
            ? ` · cadeia de pré-requisitos: ${[...d.path]
                .reverse()
                .map(
                  (t) => `${t.title} [${dateLabel(t.due)}, ${label(t.status)}]`,
                )
                .join(" → ")}`
            : ""
        }${d.sameDay >= 3 ? ` · ${d.sameDay} tarefas do responsável na mesma data` : ""}`,
        action: d.conflict
          ? "Antecipe o pré-requisito ou combine um novo prazo para a tarefa."
          : d.sameDay >= 3
            ? "Revise com o responsável a carga de trabalho para essa data."
            : "Confirme o responsável e o andamento antes do vencimento.",
      })),
  );
  const clients = atlas(data.clients, deadlines, today, data.tasks);
  dispatch(
    "ATLAS-01",
    "Saúde dos clientes",
    [...clients.values()]
      .filter((c) => c.health < 100)
      .sort((a, b) => a.health - b.health)
      .map((c) => ({
        subject: c.client.name,
        severity: c.health <= 60 ? "High" : "Watch",
        evidence: `${number(c.health)}/100 de saúde · ${c.delayed} tarefas de implantação vencidas · renovação: ${daysLabel(c.renewal)} · ${c.renewalRisk} pontos de risco de renovação · ${label(c.client.risk)} risco registrado`,
        action: c.delayed
          ? "Revise as tarefas de implantação vencidas com o responsável pelo cliente."
          : c.renewalRisk
            ? "Confirme o planejamento da renovação com o responsável pelo cliente."
            : "Revise o risco registrado com o responsável.",
      })),
  );
  const risks = sentinel(deadlines, clients);
  dispatch(
    "SENTINEL-03",
    "Riscos ponderados e conflitos de prazo",
    [...risks]
      .filter((r) => r.score >= 25)
      .sort((a, b) => b.score - a.score)
      .map((r) => ({
        subject: r.task.title,
        severity: r.severity,
        evidence: `${r.score}/100 · ${r.evidence}`,
        action: r.problem
          ? "Corrija as dependências antes de prosseguir."
          : r.blockers.length
            ? "Resolva o primeiro pré-requisito pendente antes de concluir a tarefa."
            : "Confirme o responsável e combine um plano de recuperação.",
      })),
  );
  const ranked = nexus(data, risks);
  dispatch(
    "NEXUS-02",
    "Capacidade e prioridades",
    ranked
      .filter((r) => r.needsOwner || r.blockers.length)
      .map((r) => ({
        subject: r.task.title,
        severity: r.severity,
        evidence: r.candidate
          ? `${r.candidate.owner} tem ${r.candidate.open}/${capacity} tarefas em aberto e ${r.candidate.sameDay} com o mesmo prazo · risco da tarefa ${r.score}/100`
          : `${r.ownerLoad} tarefas do responsável · ${r.blockers.length} pré-requisitos pendentes · risco da tarefa ${r.score}/100`,
        action: r.candidate
          ? `Revise a atribuição para ${r.candidate.owner}.`
          : r.needsOwner
            ? "Revise a capacidade da equipe antes de reatribuir."
            : "Revise os pré-requisitos pendentes na ordem das dependências.",
      })),
  );
  const integrity = aegis(data, paths);
  const backupValid = validateBackup(data);
  dispatch(
    "AEGIS-05",
    "Integridade e auditoria",
    [
      ...integrity,
      {
        subject: "Cópia de segurança",
        severity: backupValid ? "Info" : "High",
        evidence: `${backupValid ? "Dados válidos para cópia" : "Dados inválidos para cópia"} · ${data.activity.length} registros de auditoria`,
        action: backupValid
          ? "Exporte uma cópia antes de alterações em lote."
          : "Corrija datas e referências inválidas antes de restaurar os dados.",
      },
      ...data.activity
        .filter((line) =>
          /^AEGIS-05 \| (Operator approved|Aprovação registrada) \|/.test(line),
        )
        .slice(0, 1)
        .map((line) => ({
          subject: "Intervenção aprovada mais recente",
          severity: "Info" as const,
          evidence: line,
          action: "Consulte o resultado no histórico de atividades.",
        })),
    ],
    integrity.length || !backupValid ? "Review needed" : "Evaluated",
  );

  const proposals = oracle(ranked);
  dispatch(
    "ORACLE-04",
    "Intervenções e resumo coordenado",
    proposals.map((p) => ({
      subject: p.title,
      severity: p.score >= 75 ? "Critical" : p.score >= 50 ? "High" : "Watch",
      evidence: p.evidence,
      action: p.rationale,
    })),
  );
  dispatch("CORE-00", "Avaliação e coordenação", [
    {
      subject: `${number(events.length)} relatórios recebidos`,
      severity: "Info",
      evidence: `${ranked.length} tarefas abertas avaliadas · ${proposals.length} sugestões de atribuição`,
      action: proposals.length
        ? "Revise as evidências e aprove a atribuição antes de aplicá-la."
        : "Continue acompanhando a operação.",
    },
  ]);
  return { events, proposals, ranked, today };
}

export function approveIntervention(
  data: Data,
  proposal: Intervention,
  level: Level,
  today = date(),
): Data {
  if (level !== 2) throw new Error("A aprovação exige o nível 2.");
  const current = evaluate(data, today).proposals.find(
    (item) => item.taskId === proposal.taskId,
  );
  if (!current || current.signature !== proposal.signature)
    throw new Error("As evidências mudaram. Prepare uma nova intervenção.");
  const before = data.tasks.find((task) => task.id === current.taskId)!;
  const after = { ...before, owner: current.owner };
  return {
    ...data,
    tasks: data.tasks.map((task) => (task.id === after.id ? after : task)),
    activity: [
      `AEGIS-05 | Aprovação registrada | ${taskAudit(before, after, data.clients)} | Evidências: ${current.evidence} | Recomendação: ${current.rationale}`,
      ...data.activity,
    ],
  };
}

export function intelligenceBriefing(
  report: ReturnType<typeof evaluate>,
  level: Level,
) {
  const urgency = report.ranked
    .slice(0, 3)
    .map(
      (r) =>
        `${r.task.title} · ${label(r.severity)} ${r.score}/100 · ${r.evidence}`,
    );
  const actions =
    level > 0
      ? report.proposals.slice(0, 3).map((p) => `${p.title} — ${p.rationale}`)
      : [];
  return (
    [...urgency, ...actions].join("\n") ||
    "Nenhuma tarefa aberta na operação avaliada."
  );
}
