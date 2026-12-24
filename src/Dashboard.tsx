import {
  Activity,
  ArrowUpRight,
  ChevronRight,
  ShieldAlert,
  Users,
} from "lucide-react";
import { dateLabel, label as pt, localizeLegacyAudit, number } from "./locale";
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
          Para carregar os dados de demonstração, exporte uma cópia e use
          Redefinir demonstração em Dados e configurações.
        </div>
      )}
      <div className="stats">
        {[
          [
            "Clientes ativos",
            m.active,
            "de " + number(d.clients.length) + " clientes cadastrados",
          ],
          ["Tarefas em aberto", m.open, "Em toda a equipe"],
          ["Tarefas vencidas", m.overdue, "Precisam de atenção"],
          ["Próximos prazos", m.upcoming, "Vencem nos próximos 7 dias"],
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
        <section className="panel">
          <div className="panel-heading">
            <h2>
              <span className="amber-dot" />
              Prioridades <span className="badge">{number(urgent.length)}</span>
            </h2>
            <button onClick={() => navigate("Sentinel")}>
              Ver central de riscos <ArrowUpRight size={14} />
            </button>
          </div>
          {urgent.length === 0 && (
            <p className="overview-empty">
              Nenhuma prioridade alta no momento.
            </p>
          )}
          {urgent.slice(0, 3).map((a) => (
            <button
              className="alert-row"
              key={a.id}
              onClick={() => jump(a.kind, a.target)}
            >
              <span className="risk-icon">
                <ShieldAlert size={18} />
              </span>
              <div>
                <strong>{a.title}</strong>
                <p>{a.cause}</p>
                <small>{a.action}</small>
              </div>
              <ChevronRight size={16} />
            </button>
          ))}
        </section>
        <section className="panel health">
          <div className="panel-heading">
            <h2>Saúde dos clientes</h2>
            <Users size={17} />
          </div>
          <div className="health-number">
            {d.clients.filter((c) => c.risk === "High").length}
            <span>clientes com risco alto registrado</span>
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
            Progresso da implantação{" "}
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
            <h2>Prazos em aberto</h2>
            <button onClick={() => navigate("Nexus", "Open")}>
              Tarefas em aberto <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ENTREGA</th>
                  <th>RESPONSÁVEL</th>
                  <th>PRAZO</th>
                  <th>SITUAÇÃO</th>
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
                      <td>
                        <strong>{t.title}</strong>
                        <small>
                          {d.clients.find((c) => c.id === t.client)?.name}
                        </small>
                        {t.dependency && (
                          <small className="dependency-label">
                            Depende de:{" "}
                            {d.tasks.find((x) => x.id === t.dependency)?.title}{" "}
                            ·{" "}
                            {pt(
                              d.tasks.find((x) => x.id === t.dependency)
                                ?.status ?? "",
                            )}
                          </small>
                        )}
                      </td>
                      <td>
                        <span className="avatar tiny">
                          {t.owner
                            ? t.owner
                                .split(" ")
                                .map((s) => s[0])
                                .join("")
                            : "—"}
                        </span>
                        <span className="owner-name">
                          {t.owner || "Sem responsável"}
                        </span>
                      </td>
                      <td className={t.due < operatingDate ? "amber" : ""}>
                        {dateLabel(t.due)}
                      </td>
                      <td>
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
        <section className="panel">
          <div className="panel-heading">
            <h2>Carga da equipe</h2>
            <span className="muted">
              15 pessoas · capacidade de {capacity} por pessoa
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
                  {n > capacity ? " · Acima da capacidade" : ""}
                </b>
              </div>
            );
          })}
        </section>
      </div>
      <section className="panel activity">
        <div className="panel-heading">
          <h2>
            <Activity size={17} /> Atividade recente
          </h2>
          <button onClick={() => navigate("History")}>
            Ver histórico completo <ArrowUpRight size={14} />
          </button>
        </div>
        {d.activity
          .slice(0, 4)
          .map(localizeLegacyAudit)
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
