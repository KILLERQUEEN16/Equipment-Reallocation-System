import { operationalText } from "../locale";
import { t as tr } from "../locale";
import { riskCeiling } from "./scoring";
import {
  dateLabel,
  dateTime,
  daysLabel,
  label,
  localizeEvidenceTiming,
  localizeLegacyAudit,
  number,
} from "../locale";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  GitBranch,
  Radio,
  Scale,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  approveInterventions,
  projectInterventions,
  rejectIntervention,
  evaluate,
  type Intervention,
  type Level,
} from "./core";
import type { Data } from "../model";
import "./command-center.css";

const engines = {
  "CHRONOS-06": { label: "Prazo", icon: Clock3 },
  "ATLAS-01": { label: "Contexto do cliente", icon: Users },
  "SENTINEL-03": { label: "Avaliação de risco", icon: Activity },
  "NEXUS-02": { label: "Capacidade", icon: Scale },
  "ORACLE-04": { label: "Intervenção", icon: GitBranch },
  "AEGIS-05": { label: "Integridade e auditoria", icon: ShieldCheck },
  "CORE-00": { label: "Orquestração", icon: Radio },
};
type Engine = keyof typeof engines;
type Comparison = {
  proposal: Intervention;
  score: number;
  rawScore: number;
  ownerLoad: number;
};

export function IntelligencePanel({
  data,
  initialTaskId,
  report,
  executedAt,
  runHistory,
  execute,
  level,
  setLevel,
  commit,
  openTask,
}: {
  data: Data;
  initialTaskId: string;
  report: ReturnType<typeof evaluate>;
  executedAt: string;
  runHistory: {
    at: string;
    report: ReturnType<typeof evaluate>;
    manual: number;
  }[];
  execute: () => void;
  level: Level;
  setLevel: (level: Level) => void;
  commit: (before: Data, after: Data) => boolean;
  openTask: (id: string) => void;
}) {
  const [prepared, setPrepared] = useState<Intervention | null>(null);
  const [schedule, setSchedule] = useState<string[]>([]);
  const [pending, setPending] = useState<Intervention[]>([]);
  const [reason, setReason] = useState("");
  const [showRejection, setShowRejection] = useState(false);
  const [queueLimit, setQueueLimit] = useState(6);
  const [approved, setApproved] = useState<Comparison | null>(null);
  const [message, setMessage] = useState("");
  const [deadlineFilter, setPrazoFilter] = useState(false);
  const [engine, setEngine] = useState<Engine>("CORE-00");
  const [taskId, setTaskId] = useState(initialTaskId);
  const reviewRef = useRef<HTMLElement>(null);
  const riskRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (initialTaskId) {
      riskRef.current?.scrollIntoView({ block: "start" });
      riskRef.current?.focus({ preventScroll: true });
    }
  }, [initialTaskId]);
  useEffect(() => {
    if (prepared) reviewRef.current?.scrollIntoView({ block: "nearest" });
  }, [prepared]);
  useEffect(() => {
    if (approved) riskRef.current?.scrollIntoView({ block: "nearest" });
  }, [approved]);
  const shown = report.proposals.filter(
    (item) => !deadlineFilter || item.remaining >= 0,
  );
  const proposal =
    prepared ?? (taskId ? shown.find((item) => item.taskId === taskId) : shown[0]);
  const assessedId = approved?.proposal.taskId ?? (taskId || proposal?.taskId);
  const assessment = assessedId
    ? report.ranked.find((item) => item.task.id === assessedId)
    : report.ranked[0];
  const closedIncident = taskId && data.tasks.some(
    (item) => item.id === taskId && item.status === "Completed",
  );
  const prerequisite = assessment?.task.dependency
    ? data.tasks.find((item) => item.id === assessment.task.dependency)
    : undefined;
  const event = report.events.find((item) => item.engine === engine);
  const stale =
    !!prepared &&
    !report.proposals.some(
      (item) =>
        item.taskId === prepared.taskId &&
        item.signature === prepared.signature,
    );

  // Evaluate the candidate owner on an ephemeral copy using the same engine pipeline.
  const projected = useMemo(() => {
    if (level === 0 || !proposal || stale || approved) return null;
    try {
      const plans = [
        ...new Map(
          [...pending, proposal].map((item) => [item.taskId, item]),
        ).values(),
      ];
      const preview = projectInterventions(data, plans, report.today, schedule);
      return (
        preview.review.ranked.find(
          (item) => item.task.id === proposal.taskId,
        ) ?? null
      );
    } catch {
      return null;
    }
  }, [data, report.today, level, proposal, stale, approved, pending, schedule]);

  function prepare(item: Intervention) {
    setTaskId(item.taskId);
    setPrepared(item);
    setPending((items) =>
      items.some((existing) => existing.taskId === item.taskId)
        ? items.map((existing) =>
            existing.taskId === item.taskId ? item : existing,
          )
        : [...items, item],
    );
    setReason("");
    setShowRejection(false);
    setApproved(null);
    setMessage("");
  }

  const staleQueue = pending.some(
    (item) =>
      !report.proposals.some((current) => current.signature === item.signature),
  );
  function reject() {
    if (!prepared) return;
    try {
      if (
        !commit(
          data,
          rejectIntervention(data, prepared, level, reason, report.today),
        )
      )
        throw Error("Não foi possível gravar a rejeição.");
      setPending((items) =>
        items.filter((item) => item.taskId !== prepared.taskId),
      );
      setPrepared(null);
      setSchedule((list) => list.filter((id) => id !== prepared.taskId));
      setMessage("Rejeição registrada. A tarefa permaneceu inalterada.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível registrar a rejeição.",
      );
    }
  }
  function approve() {
    if (!prepared) return;
    try {
      const updated = approveInterventions(
        data,
        pending,
        level,
        report.today,
        schedule,
      );
      if (!commit(data, updated))
        throw new Error(
          "Não foi possível gravar a intervenção. Recarregue e confira as evidências atuais.",
        );
      const next = evaluate(updated, report.today).ranked.find(
        (item) => item.task.id === prepared.taskId,
      )!;
      setApproved({
        proposal: prepared,
        score: next.score,
        rawScore: next.rawScore,
        ownerLoad: next.ownerLoad,
      });
      setEngine("AEGIS-05");
      setMessage(
        `Aprovação registrada pelo AEGIS-05. ${prepared.owner} passa a responder por ${prepared.title}. Risco ${prepared.score} → ${next.score}/100.`,
      );
      setPrepared(null);
      setPending([]);
      setSchedule([]);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível aprovar a intervenção.",
      );
    }
  }

  function node(id: Engine) {
    const entry = report.events.find((item) => item.engine === id);
    const { label, icon: Icon } = engines[id];
    return (
      <button
        type="button"
        className="engine-card cc-node"
        aria-pressed={engine === id}
        onClick={() => setEngine(id)}
      >
        <Icon size={17} />
        <span>
          <code translate="no">{id}</code>
          <small>{tr(label)}</small>
        </span>
        <span
          className={`cc-node-count ${entry?.status === "Review needed" ? "signal-high" : ""}`}
        >
          {entry ? number(entry.findings.length) : "—"}
          <span className="sr-only">{tr("resultados")}</span>
        </span>
      </button>
    );
  }

  // Prepared state is retained across language changes. Display the current
  // localized report snapshot when it represents the same proposal.
  const preparedCopy = prepared
    ? report.proposals.find((item) => item.signature === prepared.signature) ?? prepared
    : null;
  const focused = level > 0 ? (approved?.proposal ?? preparedCopy ?? proposal) : undefined;
  const before = approved?.proposal.score ?? assessment?.score;
  const after = approved?.score ?? projected?.score;

  return (
    <div className="command-center cc">
      <div className="cc-bar">
        <div>
          <span>{dateLabel(report.today)}</span>
          <button className="button" onClick={execute}>
            {tr("Executar avaliação")}
          </button>
        </div>
        <label>
          {tr("Nível de autonomia")}{" "}
          <select
            value={level}
            onChange={(change) => {
              setLevel(Number(change.target.value) as Level);
              setPrepared(null);
              setPending([]);
              setSchedule([]);
              setApproved(null);
              setMessage("");
            }}
          >
            <option value={0}>{tr("Nível 0 · Observar")}</option>
            <option value={1}>{tr("Nível 1 · Recomendar")}</option>
            <option value={2}>{tr("Nível 2 · Preparar para aprovação")}</option>
          </select>
        </label>
      </div>
      <div className="cc-grid">
        <section
          className="panel cc-flow"
          aria-label={tr("Estado dos núcleos")}
        >
          <div className="cc-heading">
            <div>
              <h2>{tr("Fluxo de decisão")}</h2>
              <p>
                {tr(
                  "Selecione um núcleo para consultar as evidências da avaliação.",
                )}
              </p>
            </div>
          </div>
          <div className="cc-graph">
            <div className="cc-flow-row">
              {node("CHRONOS-06")}
              <ArrowRight className="cc-link" size={15} />
              {node("ATLAS-01")}
              <ArrowRight className="cc-link" size={15} />
              {node("SENTINEL-03")}
            </div>
            <div className="cc-join">
              <ArrowDown size={15} />
              <span>{tr("O risco priorizado orienta a atribuição")}</span>
            </div>
            <div className="cc-flow-row">
              {node("NEXUS-02")}
              <ArrowRight className="cc-link" size={15} />
              {node("ORACLE-04")}
              <ArrowRight className="cc-link" size={15} />
              {node("CORE-00")}
            </div>
            <div className="cc-audit-path">
              <span>{tr("As aprovações entram no histórico")}</span>
              <ArrowRight size={16} />
              {node("AEGIS-05")}
            </div>
          </div>
          {event && (
            <div className="cc-event">
              <div className="cc-event-title">
                <div>
                  <small>
                    <code translate="no">{event.engine}</code>
                  </small>
                  <h3>{tr(event.topic)}</h3>
                </div>
                <span>
                  {event.findings.length}{" "}
                  {event.findings.length === 1
                    ? tr("resultado")
                    : tr("resultados")}
                </span>
              </div>
              <p>
                {tr("Última execução:")} {dateTime(executedAt)} ·{" "}
                {label(event.status)}
              </p>
              <details className="engine-details">
                <summary>{tr("Entradas, saídas e histórico")}</summary>
                <p>
                  {tr("Entradas:")} {number(data.clients.length)}{" "}
                  {tr("clientes,")} {number(data.tasks.length)}{" "}
                  {tr("tarefas e data operacional")}
                  {dateLabel(report.today)}.
                </p>
                <p>
                  {tr("Saídas:")} {number(event.findings.length)}{" "}
                  {tr("resultados neste núcleo ·")}{" "}
                  {number(report.proposals.length)}{" "}
                  {tr("propostas coordenadas na operação.")}
                </p>
                <p>
                  {tr(
                    "Limites: execução no navegador, sem acompanhamento em segundo plano. Capacidade e experiência são inferidas dos registros, sem escala de trabalho ou cadastro de competências.",
                  )}
                </p>
                <ol className="execution-log">
                  {runHistory.map((entry, index) => (
                    <li key={index}>
                      {dateTime(entry.at)} ·{" "}
                      {label(
                        entry.report.events.find(
                          (item) => item.engine === engine,
                        )?.status ?? "Unavailable",
                      )}{" "}
                      ·{" "}
                      {entry.report.events.find(
                        (item) => item.engine === engine,
                      )?.findings.length ?? 0}{" "}
                      {tr("resultados")}
                    </li>
                  ))}
                </ol>
              </details>
              {event.findings.length ? (
                <ol className="cc-findings">
                  {event.findings.slice(0, 8).map((finding, index) => (
                    <li key={index}>
                      <div>
                        <strong>{operationalText(finding.subject)}</strong>
                        <span
                          className={`signal signal-${finding.severity.toLowerCase()}`}
                        >
                          {label(finding.severity)}
                        </span>
                      </div>
                      <p>
                        {operationalText(localizeLegacyAudit(finding.evidence))}
                      </p>
                      {finding.recordKind === "task" && finding.recordId && (
                        <button
                          className="cc-task-focus"
                          onClick={() => openTask(finding.recordId!)}
                        >
                          {tr("Abrir tarefa de origem")}
                        </button>
                      )}

                      {level > 0 && (
                        <p className="cc-action">
                          {operationalText(finding.action)}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              ) : (
                <p>{tr("Nenhum resultado nesta avaliação.")}</p>
              )}
            </div>
          )}
        </section>

        <section
          ref={riskRef}
          tabIndex={-1}
          className="panel cc-risk"
          aria-label={tr("Avaliação de risco")}
        >
          <div className="cc-heading">
            <div>
              <h2>{tr("Avaliação de risco")}</h2>
              <p>
                {approved
                  ? tr("Intervenção aprovada")
                  : tr("Problema operacional em foco")}
              </p>
            </div>
            <Activity size={21} />
          </div>
          {assessment ? (
            <>
              <div className="cc-problem">
                <span
                  className={`signal signal-${assessment.severity.toLowerCase()}`}
                >
                  {label(assessment.severity)}
                </span>
                <h3>{operationalText(assessment.task.title)}</h3>
                <p>
                  {assessment.client?.client.name ?? tr("Cliente indisponível")}
                </p>
                <div className="cc-problem-meta">
                  <span>
                    <Clock3 size={14} />
                    {daysLabel(assessment.remaining)}
                  </span>
                  <span>
                    <Users size={14} />
                    {assessment.task.owner || tr("Sem responsável")}
                  </span>
                </div>
              </div>
              <div className="cc-comparison">
                <div>
                  <small>
                    {approved ? tr("Antes da aprovação") : tr("Risco atual")}
                  </small>
                  <strong
                    className={
                      before !== undefined && before >= 50 ? "cc-elevated" : ""
                    }
                  >
                    {before}
                    <span>/100</span>
                  </strong>
                </div>
                {after !== undefined && (
                  <>
                    <ArrowRight size={19} />
                    <div>
                      <small>
                        {approved
                          ? tr("Após a aprovação")
                          : tr("Projeção se aprovada")}
                      </small>
                      <strong>
                        {after}
                        <span>/100</span>
                      </strong>
                      <small>
                        {approved?.rawScore ?? projected?.rawScore}/
                        {riskCeiling} {tr("pontos brutos")}
                      </small>
                    </div>
                  </>
                )}
              </div>
              <p className="cc-comparison-note">
                {tr("Pontos brutos:")}{" "}
                {approved?.proposal.rawScore ?? assessment.rawScore}/
                {riskCeiling}
                {tr(". Normalizado = arredondar(pontos × 100 ÷")} {riskCeiling}
                ).{" "}
                {approved
                  ? operationalText(`${approved.ownerLoad} tarefas em aberto com o novo responsável no momento da aprovação.`)
                  : after !== undefined
                    ? tr(
                        "Projeção calculada com as atribuições preparadas, sem gravar a mudança.",
                      )
                    : tr("Evidências ponderadas dos dados atuais.")}
              </p>
              <div className="cc-evidence">
                <h4>
                  {approved
                    ? tr("Evidências na aprovação")
                    : tr("Fatores de risco")}
                </h4>
                <ul>
                  {(approved?.proposal.evidence ?? assessment.evidence)
                    .split(" · ")
                    .map((factor, index) => (
                      <li key={index}>{operationalText(localizeEvidenceTiming(factor))}</li>
                    ))}
                </ul>
              </div>
              {focused && (
                <div className="cc-recommend">
                  <small>
                    <code translate="no">ORACLE-04</code> ·{" "}
                    {approved
                      ? tr("Recomendação aprovada")
                      : tr("Intervenção recomendada")}
                  </small>
                  <h4>
                    {focused.from || tr("Sem responsável")}{" "}
                    <ArrowRight size={15} /> {focused.owner}
                  </h4>
                  <p>{operationalText(focused.rationale)}</p>
                  <details>
                    <summary>{tr("Plano e alternativas")}</summary>
                    <ol>
                      {focused.steps.map((step) => (
                        <li key={operationalText(step)}>
                          {operationalText(step)}
                        </li>
                      ))}
                    </ol>
                    {focused.alternatives.length > 0 ? (
                      <ul>
                        {focused.alternatives.map((item) => (
                          <li key={item.owner}>
                            {item.owner}: {item.projectedOpen}
                            {tr("/8 com as reservas e")}
                            {item.sameDay}
                            {tr("com o mesmo prazo.")}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>
                        {tr("Nenhuma alternativa com capacidade neste lote.")}
                      </p>
                    )}
                    <p>
                      {tr(
                        "Aprove a atribuição e, se selecionado, o novo prazo. Pré-requisitos continuam sujeitos a validação humana.",
                      )}
                    </p>
                  </details>
                  {!approved && !prepared && level === 2 && (
                    <button
                      className="button primary"
                      onClick={() => prepare(focused)}
                    >
                      {tr("Revisar atribuição recomendada")}
                    </button>
                  )}
                </div>
              )}
              {assessment.score >= 75 && !approved && (
                <p className="rule-note">
                  {tr("Escalonamento interno: revise este incidente crítico antes dos demais.")}
                </p>
              )}
              {prerequisite && prerequisite.status !== "Completed" && (
                <button
                  className="button cc-open"
                  onClick={() => openTask(prerequisite.id)}
                >
                  {tr("Acompanhar pré-requisito")} · {operationalText(prerequisite.title)}
                </button>
              )}
              <button
                className="button cc-open"
                onClick={() => openTask(assessment.task.id)}
              >
                {tr("Abrir tarefa de origem")}
                <ArrowUpRight size={14} />
              </button>
            </>
          ) : (
            <p className="cc-empty">{tr(closedIncident ? "A tarefa deste incidente foi concluída." : "Nenhuma tarefa em aberto.")}</p>
          )}
        </section>
      </div>
      {message && (
        <p role="status" className="approval-message">
          {operationalText(message)}
        </p>
      )}
      {prepared && (
        <section
          ref={reviewRef}
          className="panel cc-approval"
          aria-label={tr("Intervenção preparada")}
        >
          <div className="cc-heading">
            <div>
              <h2>{tr("Revisar atribuição")}</h2>
              <p>
                {operationalText(prepared.title)} · {prepared.client}
              </p>
            </div>
            <ShieldCheck size={21} />
          </div>
          <div className="cc-approval-body">
            <strong>
              {prepared.from || tr("Sem responsável")} → {prepared.owner}
            </strong>
            <p>{operationalText(preparedCopy?.evidence ?? prepared.evidence)}</p>
            <p>{operationalText(prepared.rationale)}</p>
            {prepared.recoveryDue && (
              <label className="cc-reschedule">
                <input
                  type="checkbox"
                  checked={schedule.includes(prepared.taskId)}
                  onChange={(event) =>
                    setSchedule((list) =>
                      event.target.checked
                        ? [...list, prepared.taskId]
                        : list.filter((id) => id !== prepared.taskId),
                    )
                  }
                />
                {tr("Incluir novo prazo no plano")}:{" "}
                {dateLabel(prepared.recoveryDue)}
              </label>
            )}

            <p>
              {pending.length === 1
                ? tr("Uma atribuição preparada.")
                : `${number(pending.length)} ${tr("atribuições preparadas.")}`}{" "}
              {tr("A aprovação grava o conjunto de uma vez.")}
            </p>
            {pending.length > 1 && (
              <ul>
                {pending.map((item) => (
                  <li key={item.taskId}>
                    {operationalText(item.title)} → {item.owner}
                  </li>
                ))}
              </ul>
            )}
            {showRejection && (
              <label>
                {tr("Motivo da rejeição")}
                <input
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>
            )}
            {(stale || staleQueue) && (
              <p className="signal-high">
                {tr("As evidências mudaram. Prepare uma nova intervenção.")}
              </p>
            )}
            <div className="toolbar">
              <button
                className="button primary"
                disabled={stale || staleQueue}
                onClick={approve}
              >
                <Check size={16} />
                {tr("Aprovar atribuição")}
              </button>
              <button
                className="button"
                onClick={() => {
                  if (showRejection) reject();
                  else setShowRejection(true);
                }}
              >
                {showRejection
                  ? tr("Confirmar rejeição")
                  : tr("Rejeitar atribuição")}
              </button>
              <button
                className="button"
                onClick={() => {
                  setPrepared(null);
                  setPending([]);
                  setSchedule([]);
                }}
              >
                {tr("Cancelar")}
              </button>
            </div>
          </div>
        </section>
      )}
      {level > 0 && (
        <section className="panel intervention-panel">
          <div className="panel-heading">
            <h2>
              <ShieldCheck size={19} />
              {tr("Fila de intervenções")}{" "}
              <span className="badge">{shown.length}</span>
            </h2>
            <label>
              <input
                type="checkbox"
                checked={deadlineFilter}
                onChange={(event) => {
                  setPrazoFilter(event.target.checked);
                  setTaskId("");
                  setApproved(null);
                }}
              />{" "}
              {tr("Somente prazos próximos")}
            </label>
          </div>
          {shown.length ? (
            shown.slice(0, queueLimit).map((item) => (
              <article className="intervention" key={item.taskId}>
                <div>
                  <h3>
                    <button
                      className="cc-task-focus"
                      onClick={() => {
                        setTaskId(item.taskId);
                        setApproved(null);
                        if (!pending.length) setPrepared(null);
                        setEngine("ORACLE-04");
                        riskRef.current?.scrollIntoView({ block: "nearest" });
                      }}
                    >
                      {operationalText(item.title)}
                    </button>
                  </h3>
                  <p>{operationalText(item.evidence)}</p>
                  <p>
                    <code translate="no">ORACLE-04</code> · {operationalText(item.rationale)}
                  </p>
                </div>
                <div className="intervention-actions">
                  <span
                    className={`signal ${item.score >= 75 ? "signal-critical" : item.score >= 50 ? "signal-high" : ""}`}
                  >
                    {tr("Risco")}
                    {item.score}/100
                  </span>
                  <button
                    className="button"
                    onClick={() => openTask(item.taskId)}
                  >
                    {tr("Abrir tarefa")}
                    <ArrowUpRight size={14} />
                  </button>
                  {level === 2 && (
                    <button
                      className="button primary"
                      onClick={() => prepare(item)}
                    >
                      {pending.some((p) => p.taskId === item.taskId)
                        ? tr("Revisar atribuição")
                        : tr("Preparar atribuição")}
                    </button>
                  )}
                </div>
              </article>
            ))
          ) : (
            <p className="cc-empty">
              {tr("Nenhuma atribuição elegível para este filtro.")}
            </p>
          )}
          {shown.length > queueLimit && (
            <button
              className="button"
              onClick={() => setQueueLimit(queueLimit + 6)}
            >
              {tr("Mostrar mais intervenções")}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
