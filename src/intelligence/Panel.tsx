import {
  dateLabel,
  daysLabel,
  label,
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
  approveIntervention,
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
type Comparison = { proposal: Intervention; score: number; ownerLoad: number };

export function IntelligencePanel({
  data,
  report,
  level,
  setLevel,
  commit,
  openTask,
}: {
  data: Data;
  report: ReturnType<typeof evaluate>;
  level: Level;
  setLevel: (level: Level) => void;
  commit: (before: Data, after: Data) => boolean;
  openTask: (id: string) => void;
}) {
  const [prepared, setPrepared] = useState<Intervention | null>(null);
  const [approved, setApproved] = useState<Comparison | null>(null);
  const [message, setMessage] = useState("");
  const [deadlineFilter, setPrazoFilter] = useState(false);
  const [engine, setEngine] = useState<Engine>("CORE-00");
  const [taskId, setTaskId] = useState("");
  const reviewRef = useRef<HTMLElement>(null);
  const riskRef = useRef<HTMLElement>(null);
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
    prepared ?? shown.find((item) => item.taskId === taskId) ?? shown[0];
  const assessment =
    report.ranked.find(
      (item) =>
        item.task.id === (approved?.proposal.taskId ?? proposal?.taskId),
    ) ?? report.ranked[0];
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
    const draft = {
      ...data,
      tasks: data.tasks.map((task) =>
        task.id === proposal.taskId ? { ...task, owner: proposal.owner } : task,
      ),
    };
    return (
      evaluate(draft, report.today).ranked.find(
        (item) => item.task.id === proposal.taskId,
      ) ?? null
    );
  }, [data, report.today, level, proposal, stale, approved]);

  function prepare(item: Intervention) {
    setTaskId(item.taskId);
    setPrepared(item);
    setApproved(null);
    setMessage("");
  }

  function approve() {
    if (!prepared) return;
    try {
      const updated = approveIntervention(data, prepared, level);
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
        ownerLoad: next.ownerLoad,
      });
      setEngine("AEGIS-05");
      setMessage(
        `Aprovação registrada pelo AEGIS-05. ${prepared.owner} passa a responder por ${prepared.title}. Risco ${prepared.score} → ${next.score}/100.`,
      );
      setPrepared(null);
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
          <b>{id}</b>
          <small>{label}</small>
        </span>
        <span
          className={`cc-node-count ${entry?.status === "Review needed" ? "signal-high" : ""}`}
        >
          {entry ? number(entry.findings.length) : "—"}
          <span className="sr-only"> resultados</span>
        </span>
      </button>
    );
  }

  const focused = level > 0 ? (approved?.proposal ?? proposal) : undefined;
  const before = approved?.proposal.score ?? assessment?.score;
  const after = approved?.score ?? projected?.score;

  return (
    <div className="command-center cc">
      <div className="cc-bar">
        <div>
          <Radio size={17} />
          <strong>Central de inteligência</strong>
          <span>{dateLabel(report.today)}</span>
        </div>
        <label>
          Nível de autonomia{" "}
          <select
            value={level}
            onChange={(change) => {
              setLevel(Number(change.target.value) as Level);
              setPrepared(null);
              setApproved(null);
              setMessage("");
            }}
          >
            <option value={0}>Nível 0 · Observar</option>
            <option value={1}>Nível 1 · Recomendar</option>
            <option value={2}>Nível 2 · Preparar para aprovação</option>
          </select>
        </label>
      </div>
      <div className="cc-grid">
        <section className="panel cc-flow" aria-label="Estado dos núcleos">
          <div className="cc-heading">
            <div>
              <h2>Fluxo de decisão</h2>
              <p>
                Selecione um núcleo para consultar as evidências da avaliação.
              </p>
            </div>
            <GitBranch size={20} />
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
              <span>O risco priorizado orienta a atribuição</span>
              <span aria-hidden="true">↲</span>
            </div>
            <div className="cc-flow-row">
              {node("NEXUS-02")}
              <ArrowRight className="cc-link" size={15} />
              {node("ORACLE-04")}
              <ArrowRight className="cc-link" size={15} />
              {node("CORE-00")}
            </div>
            <div className="cc-audit-path">
              <span>As aprovações entram no histórico</span>
              <ArrowRight size={16} />
              {node("AEGIS-05")}
            </div>
          </div>
          {event && (
            <div className="cc-event">
              <div className="cc-event-title">
                <div>
                  <small>
                    {event.engine} · {label(event.status)}
                  </small>
                  <h3>{event.topic}</h3>
                </div>
                <span>
                  {event.findings.length}{" "}
                  {event.findings.length === 1 ? "resultado" : "resultados"}
                </span>
              </div>
              {event.findings.length ? (
                <ol className="cc-findings">
                  {event.findings.map((finding, index) => (
                    <li key={index}>
                      <div>
                        <strong>{finding.subject}</strong>
                        <span
                          className={`signal signal-${finding.severity.toLowerCase()}`}
                        >
                          {label(finding.severity)}
                        </span>
                      </div>
                      <p>{localizeLegacyAudit(finding.evidence)}</p>
                      {level > 0 && (
                        <p className="cc-action">{finding.action}</p>
                      )}
                    </li>
                  ))}
                </ol>
              ) : (
                <p>Nenhum resultado nesta avaliação.</p>
              )}
            </div>
          )}
        </section>

        <section
          ref={riskRef}
          className="panel cc-risk"
          aria-label="Avaliação de risco"
        >
          <div className="cc-heading">
            <div>
              <h2>Avaliação de risco</h2>
              <p>
                {approved
                  ? "Intervenção aprovada"
                  : "Problema operacional em foco"}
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
                <h3>{assessment.task.title}</h3>
                <p>
                  {assessment.client?.client.name ?? "Cliente indisponível"}
                </p>
                <div className="cc-problem-meta">
                  <span>
                    <Clock3 size={14} />
                    {daysLabel(assessment.remaining)}
                  </span>
                  <span>
                    <Users size={14} />
                    {assessment.task.owner || "Sem responsável"}
                  </span>
                </div>
              </div>
              <div className="cc-comparison">
                <div>
                  <small>
                    {approved ? "Antes da aprovação" : "Risco atual"}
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
                        {approved ? "Após a aprovação" : "Projeção se aprovada"}
                      </small>
                      <strong>
                        {after}
                        <span>/100</span>
                      </strong>
                    </div>
                  </>
                )}
              </div>
              <p className="cc-comparison-note">
                {approved
                  ? `${approved.ownerLoad} tarefas em aberto com o novo responsável no momento da aprovação.`
                  : after !== undefined
                    ? "Projeção calculada com o responsável proposto, sem gravar a mudança."
                    : "Evidências ponderadas dos dados atuais."}
              </p>
              <div className="cc-evidence">
                <h4>
                  {approved ? "Evidências na aprovação" : "Fatores de risco"}
                </h4>
                <ul>
                  {(approved?.proposal.evidence ?? assessment.evidence)
                    .split(" · ")
                    .map((factor, index) => (
                      <li key={index}>{factor}</li>
                    ))}
                </ul>
              </div>
              {focused && (
                <div className="cc-recommend">
                  <small>
                    ORACLE-04 ·{" "}
                    {approved
                      ? "Recomendação aprovada"
                      : "Intervenção recomendada"}
                  </small>
                  <h4>
                    {focused.from || "Sem responsável"} <ArrowRight size={15} />{" "}
                    {focused.owner}
                  </h4>
                  <p>{focused.rationale}</p>
                  {!approved && !prepared && level === 2 && (
                    <button
                      className="button primary"
                      onClick={() => prepare(focused)}
                    >
                      Revisar atribuição recomendada
                    </button>
                  )}
                </div>
              )}
              <button
                className="button cc-open"
                onClick={() => openTask(assessment.task.id)}
              >
                Abrir tarefa de origem <ArrowUpRight size={14} />
              </button>
            </>
          ) : (
            <p className="cc-empty">Nenhuma tarefa em aberto.</p>
          )}
        </section>
      </div>
      {message && (
        <p role="status" className="approval-message">
          {message}
        </p>
      )}
      {prepared && (
        <section
          ref={reviewRef}
          className="panel cc-approval"
          aria-label="Intervenção preparada"
        >
          <div className="cc-heading">
            <div>
              <h2>Revisar atribuição</h2>
              <p>
                {prepared.title} · {prepared.client}
              </p>
            </div>
            <ShieldCheck size={21} />
          </div>
          <div className="cc-approval-body">
            <strong>
              {prepared.from || "Sem responsável"} → {prepared.owner}
            </strong>
            <p>{prepared.evidence}</p>
            <p>{prepared.rationale}</p>
            {stale && (
              <p className="signal-high">
                As evidências mudaram. Prepare uma nova intervenção.
              </p>
            )}
            <div className="toolbar">
              <button
                className="button primary"
                disabled={stale}
                onClick={approve}
              >
                <Check size={16} /> Aprovar atribuição
              </button>
              <button className="button" onClick={() => setPrepared(null)}>
                Cancelar
              </button>
            </div>
          </div>
        </section>
      )}
      {level > 0 && (
        <section className="panel intervention-panel">
          <div className="panel-heading">
            <h2>
              <ShieldCheck size={19} /> Fila de intervenções{" "}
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
              Somente prazos próximos
            </label>
          </div>
          {shown.length ? (
            shown.map((item) => (
              <article className="intervention" key={item.taskId}>
                <div>
                  <h3>
                    <button
                      className="cc-task-focus"
                      onClick={() => {
                        setTaskId(item.taskId);
                        setApproved(null);
                        setPrepared(null);
                        setEngine("ORACLE-04");
                        riskRef.current?.scrollIntoView({ block: "nearest" });
                      }}
                    >
                      {item.title}
                    </button>
                  </h3>
                  <p>{item.evidence}</p>
                  <p>
                    <b>ORACLE-04</b> · {item.rationale}
                  </p>
                </div>
                <div className="intervention-actions">
                  <span
                    className={`signal ${item.score >= 75 ? "signal-critical" : item.score >= 50 ? "signal-high" : ""}`}
                  >
                    Risco {item.score}/100
                  </span>
                  <button
                    className="button"
                    onClick={() => openTask(item.taskId)}
                  >
                    Abrir tarefa <ArrowUpRight size={14} />
                  </button>
                  {level === 2 && (
                    <button
                      className="button primary"
                      onClick={() => prepare(item)}
                    >
                      Preparar atribuição
                    </button>
                  )}
                </div>
              </article>
            ))
          ) : (
            <p className="cc-empty">
              Nenhuma atribuição elegível para este filtro.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
