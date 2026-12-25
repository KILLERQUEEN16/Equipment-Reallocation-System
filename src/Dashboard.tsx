import { auditRows, historyText } from "./AuditHistory";
import { operationalText } from "./locale";
import { t as tr } from "./locale";
import {
  Activity,
  ArrowUpRight,
  ChevronRight,
  Users,
} from "lucide-react";
import { dateLabel, label as pt, number } from "./locale";
import {
  capacity,
  owners,
  progress,
  type Alert,
  type Data,
  type Task,
  type metrics,
} from "./model";
import type { Page } from "./Navigation";

export function Dashboard({
  data: d,
  counts: m,
  urgent,
  today: operatingDate,
  navigate,
  openTask,
  jump,
}: {
  data: Data;
  counts: ReturnType<typeof metrics>;
  urgent: Alert[];
  today: string;
  navigate: (page: Page, filter?: string) => void;
  openTask: (task: Task) => void;
  jump: (kind: Alert["kind"], id: string) => void;
}) {
  return (
    <>
      {d.clients.length < 300 && (
        <div className="rule-note">
          {tr(
            "Para carregar os dados de demonstração, exporte uma cópia e use Redefinir demonstração em Dados e configurações.",
          )}
        </div>
      )}
      <div className="stats">
        {[
          [
            tr("Clientes ativos"),
            m.active,
            tr("de") +
              " " +
              number(d.clients.length) +
              " " +
              tr("clientes cadastrados"),
          ],
          [tr("Tarefas em aberto"), m.open, tr("Em toda a equipe")],
          [tr("Tarefas vencidas"), m.overdue, tr("Precisam de atenção")],
          [tr("Próximos prazos"), m.upcoming, tr("Vencem nos próximos 7 dias")],
        ].map(([label, n, sub], i) => (
          <button
            className="stat"
            key={label}
            onClick={() =>
              i === 0
                ? navigate("Atlas", "Active")
                : navigate(
                    "Nexus",
                    i === 1 ? "Open" : i === 2 ? "Overdue" : "Upcoming",
                  )
            }
          >
            <div>
              {label}
              <ArrowUpRight size={16} />
            </div>
            <strong className={i === 2 ? "amber" : ""}>
              {number(Number(n))}
            </strong>
            <small>{sub}</small>
          </button>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-stack dashboard-worklist">
          <section className="panel">
            <div className="panel-heading">
              <h2>
                {tr("Prioridades")}
                <span className="badge">{number(urgent.length)}</span>
              </h2>
              <button onClick={() => navigate("Sentinel")}>
                {tr("Ver central de riscos")}
                <ArrowUpRight size={14} />
              </button>
            </div>
            {urgent.length === 0 && (
              <p className="overview-empty">
                {tr("Nenhuma prioridade alta no momento.")}
              </p>
            )}
            {urgent.slice(0, 3).map((a) => (
              <button
                className="alert-row"
                key={a.id}
                onClick={() => jump(a.kind, a.target)}
              >
                <div>
                  <strong>{operationalText(a.title)}</strong>
                  <p>{operationalText(a.cause)}</p>
                  <small>{operationalText(a.action)}</small>
                </div>
                <ChevronRight size={16} />
              </button>
            ))}
          </section>
          <section className="panel">
            <div className="panel-heading">
              <h2>{tr("Prazos em aberto")}</h2>
              <button onClick={() => navigate("Nexus", "Open")}>
                {tr("Tarefas em aberto")}
                <ArrowUpRight size={14} />
              </button>
            </div>
            <div className="table-wrap operational-table">
              <table>
                <thead>
                  <tr>
                    <th>{tr("Entrega")}</th>
                    <th>{tr("Responsável")}</th>
                    <th>{tr("Prazo")}</th>
                    <th>{tr("Situação")}</th>
                  </tr>
                </thead>
                <tbody>
                  {d.tasks
                    .filter((t) => t.status !== "Completed")
                    .sort((a, b) => a.due.localeCompare(b.due))
                    .slice(0, 5)
                    .map((t) => (
                      <tr
                        key={t.id}
                        onClick={() => openTask(t)}
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && openTask(t)}
                      >
                        <td data-label={tr("Entrega")}>
                          <strong>{operationalText(t.title)}</strong>
                          <small>
                            {d.clients.find((c) => c.id === t.client)?.name}
                          </small>
                          {t.dependency && (
                            <small className="dependency-label">
                              {tr("Depende de:")}{" "}
                              {operationalText(
                                d.tasks.find((x) => x.id === t.dependency)
                                  ?.title ?? "",
                              )}{" "}
                              ·{" "}
                              {pt(
                                d.tasks.find((x) => x.id === t.dependency)
                                  ?.status ?? "",
                              )}
                            </small>
                          )}
                        </td>
                        <td data-label={tr("Responsável")}>
                          <span className="avatar tiny">
                            {t.owner
                              ? t.owner
                                  .split(" ")
                                  .map((s) => s[0])
                                  .join("")
                              : "—"}
                          </span>
                          <span className="owner-name">
                            {t.owner || tr("Sem responsável")}
                          </span>
                        </td>
                        <td
                          data-label={tr("Prazo")}
                          className={t.due < operatingDate ? "amber" : ""}
                        >
                          {dateLabel(t.due)}
                        </td>
                        <td data-label={tr("Situação")}>
                          <span
                            className={
                              "badge " + t.status.toLowerCase().replace(" ", "-")
                            }
                          >
                            {pt(t.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
        <div className="dashboard-stack dashboard-context">
          <section className="panel health">
            <div className="panel-heading">
              <h2>{tr("Saúde dos clientes")}</h2>
              <Users size={17} />
            </div>
            <div className="health-number">
              {d.clients.filter((c) => c.risk === "High").length}
              <span>{tr("clientes com risco alto registrado")}</span>
            </div>
            {["Onboarding", "Active", "Renewal", "At Risk"].map((s) => (
              <div className="health-row" key={pt(s)}>
                <span>{pt(s)}</span>
                <div className="bar">
                  <i
                    style={{
                      width:
                        (100 * d.clients.filter((c) => c.stage === s).length) /
                          Math.max(1, d.clients.length) +
                        "%",
                    }}
                  />
                </div>
                <b>{d.clients.filter((c) => c.stage === s).length}</b>
              </div>
            ))}
            <div className="health-foot">
              {tr("Progresso da implantação")}{" "}
              <strong>
                {Math.round(
                  d.clients
                    .filter((c) => c.stage === "Onboarding")
                    .reduce((n, c) => n + progress(d, c.id), 0) /
                    Math.max(
                      1,
                      d.clients.filter((c) => c.stage === "Onboarding").length,
                    ),
                )}
                %
              </strong>
            </div>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <h2>{tr("Carga da equipe")}</h2>
              <span className="muted">
                {tr("15 pessoas · capacidade de")} {capacity} {tr("por pessoa")}
              </span>
            </div>
            {owners.map((o, i) => {
              const n = d.tasks.filter(
                (t) => t.owner === o && t.status !== "Completed",
              ).length;
              return (
                <div className="workload" key={o}>
                  <span className={"avatar color" + i}>
                    {o
                      .split(" ")
                      .map((s) => s[0])
                      .join("")}
                  </span>
                  <div>
                    <strong>{o}</strong>
                    <div className="bar">
                      <i
                        style={{
                          width: Math.min(100, (n / capacity) * 100) + "%",
                        }}
                      />
                    </div>
                  </div>
                  <b className={n > capacity ? "amber" : ""}>
                    {n}/{capacity}
                    {n > capacity ? tr(" · Acima da capacidade") : ""}
                  </b>
                </div>
              );
            })}
          </section>
        </div>
      </div>
      <section className="panel activity">
        <div className="panel-heading">
          <h2>
            <Activity size={17} />
            {tr("Atividade recente")}
          </h2>
          <button onClick={() => navigate("History")}>
            {tr("Ver histórico completo")}
            <ArrowUpRight size={14} />
          </button>
        </div>
        {auditRows(d)
          .slice(0, 4)
          .map(historyText)
          .map((a, i) => (
            <p key={i}>
              <span className="dot" />
              {a}
            </p>
          ))}
      </section>
    </>
  );
}
