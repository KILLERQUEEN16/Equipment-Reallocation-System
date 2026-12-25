import { dateLabel, dateTime, label, operationalText, t as tr } from "./locale";
import type { AuditEvent, AuditSnapshot } from "./audit";
import type { Data } from "./model";
import { localizeLegacyAudit } from "./locale";

const decisions = {
  Approved: "Aprovação registrada",
  Rejected: "Intervenção rejeitada",
  "Task saved": "Tarefa salva",
  "Client saved": "Cliente salvo",
};
const factors: Record<string, string> = {
  deadline: "Prazo",
  priority: "Prioridade",
  dependency: "Pré-requisito",
  ownership: "Responsável",
  client: "Saúde dos clientes",
  conflict: "Conflito de prazo",
};
export type HistoryRow =
  | { kind: "event"; event: AuditEvent }
  | { kind: "legacy"; text: string };

export function auditRows(data: Data): HistoryRow[] {
  const events = new Map((data.audit ?? []).map((event) => [event.id, event]));
  const rows: HistoryRow[] = [];
  for (const line of data.activity) {
    const marker = line.lastIndexOf(" | audit:");
    const event =
      marker === -1 ? undefined : events.get(line.slice(marker + 9));
    if (event) {
      rows.push({ kind: "event", event });
      events.delete(event.id);
    } else rows.push({ kind: "legacy", text: localizeLegacyAudit(line) });
  }
  return [
    ...[...events.values()].map((event) => ({ kind: "event", event }) as const),
    ...rows,
  ];
}

export function historyText(row: HistoryRow) {
  if (row.kind === "legacy") return operationalText(row.text);
  const e = row.event;
  return [
    tr(decisions[e.decision]),
    operationalText(e.record.title),
    e.record.client,
    e.before?.owner,
    e.after.owner,
    e.reason,
    dateTime(e.at),
  ]
    .filter(Boolean)
    .join(" · ");
}

function Snapshot({ item }: { item: AuditSnapshot | null }) {
  if (!item) return <span>—</span>;
  return (
    <dl className="audit-values">
      <div>
        <dt>{tr("Responsável")}</dt>
        <dd>{item.owner || tr("Sem responsável")}</dd>
      </div>
      {item.due && (
        <div>
          <dt>{tr("Prazo")}</dt>
          <dd>{dateLabel(item.due)}</dd>
        </div>
      )}
      {item.status && (
        <div>
          <dt>{tr("Situação")}</dt>
          <dd>{label(item.status)}</dd>
        </div>
      )}
      {item.risk && (
        <div>
          <dt>{tr("Risco")}</dt>
          <dd>
            {item.risk.normalized}/100 · {item.risk.raw} {tr("pontos brutos")}
          </dd>
        </div>
      )}
    </dl>
  );
}
export function AuditRecord({ row }: { row: HistoryRow }) {
  if (row.kind === "legacy")
    return (
      <div className="audit-record audit-legacy">
        <small>{tr("Registro legado")}</small>
        <p>{operationalText(row.text)}</p>
      </div>
    );
  const { event: e } = row;
  return (
    <article className="audit-record">
      <header className="audit-record-heading">
        <div>
          <small><code translate="no">AEGIS-05</code> · {tr(decisions[e.decision])}</small>
          <h3>{operationalText(e.record.title)}</h3>
        </div>
        <time dateTime={e.at}>{dateTime(e.at)}</time>
      </header>
      {e.record.client && <p>{e.record.client}</p>}
      <div className="audit-delta">
        <div>
          <b>{tr("Antes")}</b>
          <Snapshot item={e.before} />
        </div>
        <div>
          <b>{tr("Depois")}</b>
          <Snapshot item={e.after} />
        </div>
      </div>
      {(e.evidence.length > 0 || e.dependencies.length > 0 || e.reason) && (
        <details>
          <summary>{tr("Evidências e motivo")}</summary>
          {e.evidence.length > 0 && (
            <ul>
              {e.evidence.map((item) => (
                <li key={item.factor}>
                  {tr(factors[item.factor] ?? item.factor)}: +{item.points}
                </li>
              ))}
            </ul>
          )}
          {e.dependencies.length > 0 && (
            <p>
              {tr(e.decision === "Task saved" ? "Pré-requisitos" : "Pré-requisitos pendentes")}: {e.dependencies.join(", ")}
            </p>
          )}
          {e.reason && (
            <p>
              {tr(e.decision === "Task saved" ? "Resolução" : "Motivo da rejeição")}: {e.reason}
            </p>
          )}
        </details>
      )}
    </article>
  );
}
export function exportAudit(data: Data) {
  return auditRows(data).map((row) => {
    const e = row.kind === "event" ? row.event : null;
    return {
      [tr("Data e hora")]: e ? dateTime(e.at) : "",
      [tr("Decisão")]: e ? tr(decisions[e.decision]) : tr("Registro legado"),
      [tr("Registro")]: e ? operationalText(e.record.title) : historyText(row),
      [tr("Antes")]: e ? formatSnapshot(e.before) : "",
      [tr("Depois")]: e ? formatSnapshot(e.after) : "",
      [tr("Evidências e motivo")]: e
        ? [
            ...e.evidence.map(
              (item) =>
                `${tr(factors[item.factor] ?? item.factor)}: +${item.points}`,
            ),
            e.reason,
          ]
            .filter(Boolean)
            .join(" · ")
        : "",
    };
  });
}
function formatSnapshot(item: AuditSnapshot | null) {
  return item
    ? [
        item.owner || tr("Sem responsável"),
        item.due && dateLabel(item.due),
        item.status && label(item.status),
        item.risk && `${item.risk.normalized}/100`,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
}
