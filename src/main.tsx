import { Navigation, pageNames, type Page } from "./Navigation";
import {
  dateLabel,
  label as pt,
  localizeLegacyAudit,
  number,
  searchKey,
} from "./locale";
import {
  loadWorkspace,
  normalizeDemoText,
  persistWorkspace,
  saveClient,
  saveTask,
} from "./workspace";
import { About } from "./About";
import {
  evaluate,
  intelligenceBriefing,
  type Level,
} from "./intelligence/core";
import { validateBackup } from "./intelligence/engines";
import { IntelligencePanel } from "./intelligence/Panel";
import React, { useState, useMemo, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Users,
  ShieldAlert,
  Sparkles,
  ArrowUpRight,
  Plus,
  Search,
  Download,
  RotateCcw,
  ChevronRight,
  Activity,
  Command,
  X,
  Menu,
  Check,
  Upload,
} from "lucide-react";
import {
  seed,
  date,
  metrics,
  progress,
  risks,
  briefing,
  csv,
  owners,
  stages,
  statuses,
  workTypes,
  capacity,
  type Data,
  type Client,
  type Task,
} from "./model";
import "./style.css";
const fields: Record<string, string> = {
  name: "Nome",
  owner: "Responsável",
  stage: "Etapa",
  milestone: "Marco",
  renewal: "Data de renovação",
  risk: "Risco",
  notes: "Observações",
  title: "Título",
  client: "Cliente vinculado",
  due: "Prazo",
  priority: "Prioridade",
  status: "Situação",
  dependency: "Pré-requisito",
  classification: "Classificação",
  kind: "Tipo de tarefa",
  resolution: "Resolução",
};
function App() {
  const [loaded] = useState(() =>
    loadWorkspace({ getItem: (key) => window.localStorage.getItem(key) }),
  );
  const [d, setD] = useState<Data>(loaded.data);
  const [page, setPage] = useState<Page>("Core");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All");
  const [workType, setWorkType] = useState("All");
  const [ownerFilter, setOwnerFilter] = useState("All");
  const [limit, setLimit] = useState(24);
  const [kanban, setKanban] = useState(false);
  const [edit, setEdit] = useState<{
    kind: "client" | "task";
    value: Client | Task;
  } | null>(null);
  const [notice, setNotice] = useState(loaded.warning);
  const [guide, setGuide] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [reset, setReset] = useState(false);
  const [operatingDate, setOperatingDate] = useState(() => date());
  const [level, setLevel] = useState<Level>(1);
  useEffect(() => {
    if (!mobile) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobile(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [mobile]);
  useEffect(() => {
    const refresh = () => setOperatingDate(date());
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const report = useMemo(() => evaluate(d, operatingDate), [d, operatingDate]);
  const executive =
    briefing(d) +
    "\n\nAVALIAÇÃO DOS NÚCLEOS\n" +
    intelligenceBriefing(report, level);
  const m = metrics(d);
  const ranking = new Map(
    report.ranked.map((item) => [item.task.id, item.score]),
  );
  const alerts = risks(d).sort(
    (a, b) => (ranking.get(b.target) ?? 0) - (ranking.get(a.target) ?? 0),
  );
  const activity = d.activity
    .map(localizeLegacyAudit)
    .filter((line) => searchKey(line).includes(searchKey(q)));
  function save(next: Data, replace = false) {
    try {
      persistWorkspace(localStorage, d, next, replace);
      setD(next);
      return true;
    } catch (error) {
      setNotice(
        error instanceof Error && error.name !== "QuotaExceededError"
          ? error.message
          : "Armazenamento indisponível. Exporte uma cópia dos dados.",
      );
      return false;
    }
  }
  function commitIntervention(before: Data, after: Data) {
    if (before !== d) return false;
    persistWorkspace(localStorage, before, after);
    setD(after);
    return true;
  }
  function navigate(p: Page) {
    setPage(p);
    setQ("");
    setFilter("All");
    setWorkType("All");
    setOwnerFilter("All");
    setLimit(24);
    setMobile(false);
  }
  function openTask(t: Task) {
    setEdit({
      kind: "task",
      value: {
        ...t,
        kind: t.kind || "Onboarding",
        resolution: t.resolution || "",
      },
    });
  }
  function openClient(c: Client) {
    setEdit({ kind: "client", value: { ...c } });
  }
  function jump(kind: string, id: string) {
    navigate(kind === "task" ? "Nexus" : "Atlas");
    if (kind === "task") {
      const t = d.tasks.find((t) => t.id === id);
      if (t) openTask(t);
    } else {
      const c = d.clients.find((c) => c.id === id);
      if (c) openClient(c);
    }
  }
  function download(name: string, content: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!edit) return;
    try {
      const next =
        edit.kind === "task"
          ? saveTask(d, edit.value as Task, operatingDate)
          : saveClient(d, edit.value as Client);
      if (save(next)) {
        setEdit(null);
        setNotice("Alterações salvas.");
      }
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar as alterações.",
      );
    }
  }
  const tasks = d.tasks.filter(
    (t) =>
      searchKey(
        t.title +
          " " +
          t.owner +
          " " +
          d.clients.find((c) => c.id === t.client)?.name,
      ).includes(searchKey(q)) &&
      (filter === "All" || t.status === filter) &&
      (workType === "All" || (t.kind || "Onboarding") === workType) &&
      (ownerFilter === "All" || t.owner === ownerFilter),
  );
  const clients = d.clients.filter(
    (c) =>
      searchKey(c.name + " " + c.owner).includes(searchKey(q)) &&
      (filter === "All" || c.stage === filter),
  );
  const visibleTasks = tasks.slice(0, limit),
    visibleClients = clients.slice(0, limit);
  const demo = d.tasks.find((t) => t.id === "t0"),
    block = d.tasks.find((t) => t.id === "t1");
  return (
    <div className="shell">
      <Navigation
        page={page}
        mobile={mobile}
        navigate={navigate}
        alertCount={alerts.length}
      />
      <div className="main">
        <header>
          <div className="breadcrumb">
            <button
              className="mobile-menu"
              aria-label="Abrir menu"
              aria-expanded={mobile}
              aria-controls="workspace-navigation"
              onClick={() => setMobile(!mobile)}
            >
              <Menu size={20} />
            </button>
            Operação <ChevronRight size={13} />
            <strong>{pageNames[page]}</strong>
          </div>
          <span className="demo-pill">
            <span className="dot" /> DADOS DE DEMONSTRAÇÃO
          </span>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                LAZARUS {pageNames[page]?.toLocaleUpperCase("pt-BR")}{" "}
                <span>/ UL-001</span>
              </div>
              <h1>
                {page === "Core"
                  ? "Painel de operações"
                  : page === "Intelligence"
                    ? "Inteligência operacional"
                    : page === "Atlas"
                      ? "Carteira de clientes"
                      : page === "Nexus"
                        ? "Tarefas operacionais"
                        : page === "Sentinel"
                          ? "Riscos operacionais"
                          : page === "Oracle"
                            ? "Resumo diário da operação"
                            : page === "History"
                              ? "Histórico de decisões"
                              : page === "About"
                                ? "Sobre o Lazarus UL-001"
                                : "Dados e configurações"}
              </h1>
              <p>
                {page === "Core"
                  ? "Acompanhe tarefas, prazos e pontos de atenção."
                  : page === "Intelligence"
                    ? "Revise os indicadores dos núcleos e as propostas de intervenção."
                    : page === "Atlas"
                      ? "Acompanhe implantação, marcos e renovações."
                      : page === "Nexus"
                        ? "Organize responsáveis, prazos e dependências."
                        : page === "Sentinel"
                          ? "Alertas calculados com os dados da operação."
                          : page === "Oracle"
                            ? "Prioridades, prazos e acompanhamento de clientes."
                            : page === "History"
                              ? "Consulte responsáveis, decisões e resultados."
                              : page === "About"
                                ? "A origem e os princípios do sistema."
                                : "Exporte, restaure ou redefina os dados desta operação."}
              </p>
            </div>
            {page === "Core" ? (
              <button className="button" onClick={() => navigate("Oracle")}>
                <Sparkles size={16} />
                Resumo diário
                <ArrowUpRight size={16} />
              </button>
            ) : page === "Atlas" || page === "Nexus" ? (
              <button
                className="button primary"
                onClick={() =>
                  setEdit(
                    page === "Atlas"
                      ? {
                          kind: "client",
                          value: {
                            id: crypto.randomUUID(),
                            name: "",
                            owner: owners[0],
                            stage: "New",
                            milestone: "",
                            renewal: date(90),
                            risk: "Low",
                            notes: "",
                          },
                        }
                      : {
                          kind: "task",
                          value: {
                            id: crypto.randomUUID(),
                            title: "",
                            owner: "",
                            client: d.clients[0]?.id || "",
                            due: date(1),
                            priority: "Medium",
                            status: "Pending",
                            dependency: "",
                            classification: "Internal",
                            kind: "Onboarding",
                            resolution: "",
                          },
                        },
                  )
                }
              >
                <Plus size={16} />
                {page === "Atlas" ? "Novo cliente" : "Nova tarefa"}
              </button>
            ) : null}
          </div>
          {demo && block && (page === "Core" || guide) && (
            <section className="guide-banner">
              <div className="guide-icon">
                <Command size={20} />
              </div>
              <div>
                <strong>Demonstração guiada</strong>
                <p>
                  Resolva uma tarefa de implantação vencida, do diagnóstico ao
                  registro da conclusão.
                </p>
              </div>
              <button onClick={() => setGuide(!guide)} className="button">
                {guide ? "Ocultar guia" : "Iniciar demonstração"}
                <ArrowUpRight size={16} />
              </button>
            </section>
          )}
          {guide && (
            <section className="panel guide">
              <h3>Fluxo guiado · Skybound Trampoline Park</h3>
              <ol>
                <li className={demo?.due && demo.due < date() ? "done" : ""}>
                  Identifique a tarefa de implantação vencida.{" "}
                  <button onClick={() => jump("task", "t0")}>
                    Abrir tarefa
                  </button>
                </li>
                <li>
                  Confira a causa e a ação recomendada.{" "}
                  <button onClick={() => navigate("Sentinel")}>
                    Ver riscos
                  </button>
                </li>
                <li className={demo?.owner ? "done" : ""}>
                  Defina um responsável e salve.
                </li>
                <li className={block?.status === "Completed" ? "done" : ""}>
                  Conclua “Aprovar materiais da marca”.{" "}
                  <button onClick={() => jump("task", "t1")}>
                    Abrir pré-requisito
                  </button>
                </li>
                <li className={demo?.status === "Completed" ? "done" : ""}>
                  Conclua a tarefa e registre a resolução.{" "}
                  <button onClick={() => jump("task", "t0")}>
                    Voltar à tarefa
                  </button>
                </li>
                <li>
                  Acompanhe o progresso: <b>{progress(d, "c0")}%</b> · tarefas
                  em aberto: <b>{m.open}</b> · vencidas: <b>{m.overdue}</b>.{" "}
                  <button onClick={() => navigate("Core")}>Ver painel</button>
                </li>
              </ol>
            </section>
          )}
          {page === "Core" && (
            <>
              {d.clients.length < 300 && (
                <div className="rule-note">
                  Para carregar os dados de demonstração, exporte uma cópia e
                  use Redefinir demonstração em Dados e configurações.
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
                      navigate(
                        i === 0 ? "Atlas" : i === 2 ? "Sentinel" : "Nexus",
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
                      Prioridades{" "}
                      <span className="badge">
                        {alerts.filter((a) => a.severity === "High").length}
                      </span>
                    </h2>
                    <button onClick={() => navigate("Sentinel")}>
                      Ver central de riscos <ArrowUpRight size={14} />
                    </button>
                  </div>
                  {alerts
                    .filter((a) => a.severity === "High")
                    .slice(0, 3)
                    .map((a) => (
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
                              (100 *
                                d.clients.filter((c) => c.stage === s).length) /
                                d.clients.length +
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
                            d.clients.filter((c) => c.stage === "Onboarding")
                              .length,
                          ),
                      )}
                      %
                    </strong>
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-heading">
                    <h2>Prazos em aberto</h2>
                    <button onClick={() => navigate("Nexus")}>
                      Todas as tarefas <ArrowUpRight size={14} />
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
                              onKeyDown={(e) =>
                                e.key === "Enter" && openTask(t)
                              }
                            >
                              <td>
                                <strong>{t.title}</strong>
                                <small>
                                  {
                                    d.clients.find((c) => c.id === t.client)
                                      ?.name
                                  }
                                </small>
                                {t.dependency && (
                                  <small className="dependency-label">
                                    Depende de:{" "}
                                    {
                                      d.tasks.find((x) => x.id === t.dependency)
                                        ?.title
                                    }{" "}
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
                              <td className={t.due < date() ? "amber" : ""}>
                                {dateLabel(t.due)}
                              </td>
                              <td>
                                <span
                                  className={
                                    "badge " +
                                    t.status.toLowerCase().replace(" ", "-")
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
                                width:
                                  Math.min(100, (n / capacity) * 100) + "%",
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
          )}
          {(page === "Atlas" || page === "Nexus") && (
            <>
              <div className="toolbar">
                <label className="search">
                  <Search size={17} />
                  <input
                    aria-label="Buscar registros"
                    placeholder={
                      page === "Atlas" ? "Buscar clientes…" : "Buscar tarefas…"
                    }
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </label>
                <select
                  aria-label="Filtrar registros"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {["All", ...(page === "Atlas" ? stages : statuses)].map(
                    (x) => (
                      <option key={x} value={x}>
                        {pt(x)}
                      </option>
                    ),
                  )}
                </select>
                {page === "Nexus" && (
                  <>
                    <select
                      aria-label="Filtrar por tipo"
                      value={workType}
                      onChange={(e) => {
                        setWorkType(e.target.value);
                        setLimit(24);
                      }}
                    >
                      {["All", ...workTypes].map((x) => (
                        <option key={x} value={x}>
                          {pt(x)}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filtrar por responsável"
                      value={ownerFilter}
                      onChange={(e) => {
                        setOwnerFilter(e.target.value);
                        setLimit(24);
                      }}
                    >
                      <option value="All">Todos os responsáveis</option>
                      <option value="">Sem responsável</option>
                      {owners.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </>
                )}
                {page === "Nexus" && (
                  <button className="button" onClick={() => setKanban(!kanban)}>
                    {kanban ? "Exibir lista" : "Exibir quadro"}
                  </button>
                )}
                <button
                  className="button"
                  onClick={() =>
                    download(
                      page.toLowerCase() + ".csv",
                      csv(page === "Atlas" ? d.clients : d.tasks),
                      "text/csv",
                    )
                  }
                >
                  <Download size={15} />
                  Exportar CSV
                </button>
              </div>
              {page === "Atlas" ? (
                <div className="client-grid">
                  {visibleClients.map((c) => (
                    <button
                      className="panel client-card"
                      key={c.id}
                      onClick={() => openClient(c)}
                    >
                      <div className="client-top">
                        <span className="company-icon">
                          {c.name.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="badge">{pt(c.stage)}</span>
                      </div>
                      <h2>{c.name}</h2>
                      <p>{c.owner}</p>
                      <div className="client-progress">
                        <span>Progresso da implantação</span>
                        <b>{progress(d, c.id)}%</b>
                      </div>
                      <div className="bar">
                        <i style={{ width: progress(d, c.id) + "%" }} />
                      </div>
                      <dl>
                        <dt>Próximo marco</dt>
                        <dd>{c.milestone || "Não definido"}</dd>
                        <dt>Renovação</dt>
                        <dd>
                          {dateLabel(c.renewal)}{" "}
                          <span
                            className={c.risk === "High" ? "amber" : "green"}
                          >
                            {" "}
                            · Risco {pt(c.risk).toLocaleLowerCase("pt-BR")}
                          </span>
                        </dd>
                      </dl>
                      <small>
                        Registro fictício <ArrowUpRight size={13} />
                      </small>
                    </button>
                  ))}
                </div>
              ) : kanban ? (
                <div className="kanban">
                  {statuses.map((s) => (
                    <section className="kanban-column" key={pt(s)}>
                      <h3>
                        {pt(s)}{" "}
                        <span className="badge">
                          {tasks.filter((t) => t.status === s).length}
                        </span>
                      </h3>
                      {visibleTasks
                        .filter((t) => t.status === s)
                        .map((t) => (
                          <button
                            className="task-card"
                            onClick={() => openTask(t)}
                            key={t.id}
                          >
                            <span
                              className={
                                "badge priority-" + t.priority.toLowerCase()
                              }
                            >
                              Prioridade{" "}
                              {pt(t.priority).toLocaleLowerCase("pt-BR")}
                            </span>
                            <h3>{t.title}</h3>
                            <p>
                              {d.clients.find((c) => c.id === t.client)?.name}
                            </p>
                            <small>
                              {t.owner || "Sem responsável"} ·{" "}
                              {dateLabel(t.due)}
                            </small>
                          </button>
                        ))}
                    </section>
                  ))}
                </div>
              ) : (
                <section className="panel table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>TAREFA / CLIENTE</th>
                        <th>RESPONSÁVEL</th>
                        <th>PRAZO</th>
                        <th>PRIORIDADE</th>
                        <th>SITUAÇÃO</th>
                        <th>TIPO</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleTasks.map((t) => (
                        <tr
                          key={t.id}
                          tabIndex={0}
                          onKeyDown={(e) => e.key === "Enter" && openTask(t)}
                          onClick={() => openTask(t)}
                        >
                          <td>
                            <strong>{t.title}</strong>
                            <small>
                              {d.clients.find((c) => c.id === t.client)?.name}
                            </small>
                            {t.dependency && (
                              <small className="dependency-label">
                                Depende de:{" "}
                                {
                                  d.tasks.find((x) => x.id === t.dependency)
                                    ?.title
                                }{" "}
                                ·{" "}
                                {pt(
                                  d.tasks.find((x) => x.id === t.dependency)
                                    ?.status ?? "",
                                )}
                              </small>
                            )}
                          </td>
                          <td>
                            <span
                              className={
                                t.owner
                                  ? "owner-label"
                                  : "owner-label unassigned"
                              }
                            >
                              {t.owner || "Sem responsável"}
                            </span>
                          </td>
                          <td
                            className={
                              t.due < date() && t.status !== "Completed"
                                ? "amber"
                                : ""
                            }
                          >
                            {dateLabel(t.due)}
                          </td>
                          <td>
                            <span
                              className={
                                "badge priority-" + t.priority.toLowerCase()
                              }
                            >
                              {pt(t.priority)}
                            </span>
                          </td>
                          <td>
                            <span
                              className={
                                "badge status-" +
                                t.status.toLowerCase().replace(" ", "-")
                              }
                            >
                              {pt(t.status)}
                            </span>
                          </td>
                          <td>
                            {pt(t.kind || "Onboarding")}
                            <small>{pt(t.classification)}</small>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}
              <div className="toolbar pagination">
                <span>
                  Exibindo{" "}
                  {Math.min(limit, (page === "Atlas" ? clients : tasks).length)}{" "}
                  de {(page === "Atlas" ? clients : tasks).length} registros
                  encontrados
                </span>
                {(page === "Atlas" ? clients : tasks).length > limit && (
                  <button
                    className="button"
                    onClick={() => setLimit(limit + 24)}
                  >
                    Mostrar mais 24
                  </button>
                )}
              </div>
              {(page === "Atlas" ? clients : tasks).length === 0 && (
                <p className="empty">
                  Nenhum registro encontrado. Ajuste a busca ou o filtro.
                </p>
              )}
            </>
          )}
          {page === "Intelligence" && (
            <IntelligencePanel
              data={d}
              report={report}
              level={level}
              setLevel={setLevel}
              commit={commitIntervention}
              openTask={(id) => jump("task", id)}
            />
          )}
          {page === "Sentinel" && (
            <>
              <div className="rule-note">
                <ShieldAlert size={18} /> {alerts.length} alertas ativos
                calculados com os dados atuais.
              </div>
              <div className="risk-grid">
                {alerts.slice(0, limit).map((a) => (
                  <section
                    className={
                      "panel risk-card severity-" + a.severity.toLowerCase()
                    }
                    key={a.id}
                  >
                    <div>
                      <span
                        className={
                          "badge " + (a.severity === "High" ? "blocked" : "")
                        }
                      >
                        Prioridade {pt(a.severity).toLocaleLowerCase("pt-BR")}
                      </span>
                      <ShieldAlert size={19} />
                    </div>
                    <h2>{a.title}</h2>
                    <p>{a.cause}</p>
                    <div className="recommendation">
                      <small>AÇÃO RECOMENDADA</small>
                      <p>{a.action}</p>
                    </div>
                    <button
                      className="button"
                      onClick={() => jump(a.kind, a.target)}
                    >
                      {a.kind === "task" ? "Abrir tarefa" : "Abrir cliente"}
                      <ArrowUpRight size={15} />
                    </button>
                  </section>
                ))}
              </div>
              {alerts.length > limit && (
                <button className="button" onClick={() => setLimit(limit + 24)}>
                  Mostrar mais riscos ({alerts.length - limit} restantes)
                </button>
              )}
              {!alerts.length && <p>Nenhum risco operacional ativo.</p>}
            </>
          )}
          {page === "Oracle" && (
            <section className="panel briefing">
              <div className="panel-heading">
                <h2>
                  <Sparkles size={18} /> Resumo operacional
                </h2>
                <button
                  className="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(executive);
                      setNotice("Resumo copiado.");
                    } catch {
                      setNotice(
                        "Área de transferência indisponível. Selecione e copie o texto do resumo.",
                      );
                    }
                  }}
                >
                  Copiar resumo
                </button>
              </div>
              <pre>{executive}</pre>
            </section>
          )}
          {page === "History" && (
            <section className="panel history">
              <div className="panel-heading">
                <h2>Trilha de decisões · {d.activity.length} eventos</h2>
                <button
                  className="button"
                  onClick={() =>
                    download(
                      "activity.csv",
                      csv(
                        d.activity.map((event) => ({
                          registro: localizeLegacyAudit(event),
                        })),
                      ),
                      "text/csv",
                    )
                  }
                >
                  Exportar histórico em CSV
                </button>
              </div>
              <label className="search">
                <Search size={17} />
                <input
                  aria-label="Buscar atividade"
                  placeholder="Buscar cliente, tarefa, responsável ou resolução…"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setLimit(24);
                  }}
                />
              </label>
              {activity.slice(0, limit).map((a, i) => (
                <p key={i}>{a}</p>
              ))}
              {activity.length > limit && (
                <button className="button" onClick={() => setLimit(limit + 24)}>
                  Mostrar mais eventos
                </button>
              )}
            </section>
          )}
          {page === "About" && <About />}
          {page === "Settings" && (
            <section className="panel settings">
              <h2>Exportação e restauração</h2>
              <p>
                Os dados de demonstração são fictícios. Exporte uma cópia antes
                de limpar o armazenamento deste navegador.
              </p>
              <div className="toolbar">
                <button
                  className="button"
                  onClick={() =>
                    download(
                      "lazarus-backup.json",
                      JSON.stringify(d, null, 2),
                      "application/json",
                    )
                  }
                >
                  <Download size={16} />
                  Exportar cópia JSON
                </button>
                <label className="button">
                  <Upload size={16} />
                  Restaurar JSON
                  <input
                    aria-label="Restaurar cópia JSON"
                    type="file"
                    accept="application/json"
                    hidden
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        const data = JSON.parse(await f.text());
                        if (!validateBackup(data)) throw Error();
                        if (save(normalizeDemoText(data), true))
                          setNotice("Cópia restaurada.");
                      } catch {
                        setNotice(
                          "Cópia inválida. Os registros existentes foram preservados.",
                        );
                      }
                      e.target.value = "";
                    }}
                  />
                </label>
                <button
                  className="button"
                  onClick={() =>
                    download("clients.csv", csv(d.clients), "text/csv")
                  }
                >
                  Clientes em CSV
                </button>
                <button
                  className="button"
                  onClick={() =>
                    download("tasks.csv", csv(d.tasks), "text/csv")
                  }
                >
                  Tarefas em CSV
                </button>
              </div>
              <h2>Reiniciar a demonstração</h2>
              <p>
                A redefinição substitui todos os registros locais por 320
                unidades fictícias, 15 integrantes e 120 tarefas. Os prazos são
                recalculados a partir da data de hoje.
              </p>
              <button className="button danger" onClick={() => setReset(true)}>
                <RotateCcw size={16} />
                Redefinir demonstração
              </button>
              <h2>Awakening 0.2.0 · UL-001</h2>
              <p>
                Aplicação demonstrativa com dados locais. Consulte a
                documentação para importar o CSV no Airtable.
              </p>
            </section>
          )}
          <footer>
            <span>
              LAZARUS UL-001 <b>/ AWAKENING 0.2.0</b>
            </span>
            <span>
              <span className="dot" /> Dados fictícios · Armazenamento local
            </span>
          </footer>
        </main>
      </div>
      {notice && (
        <div className="toast" role="status">
          {notice}
          <button aria-label="Dispensar aviso" onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}
      {reset && (
        <div className="overlay">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar redefinição"
          >
            <h2>Redefinir os dados de demonstração?</h2>
            <p>
              Esta ação substitui os clientes e as tarefas deste navegador.
              Exporte uma cópia para conservar seus dados.
            </p>
            <div className="toolbar">
              <button className="button" onClick={() => setReset(false)}>
                Cancelar
              </button>
              <button
                className="button danger"
                onClick={() => {
                  if (save(seed(), true)) {
                    setReset(false);
                    setGuide(true);
                    navigate("Core");
                    setNotice("Demonstração restaurada.");
                  }
                }}
              >
                Confirmar redefinição
              </button>
            </div>
          </section>
        </div>
      )}
      {edit && (
        <div className="overlay">
          <form
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={
              edit.kind === "task" ? "Editar tarefa" : "Editar cliente"
            }
            onSubmit={submit}
          >
            <div className="panel-heading">
              <h2>
                {edit.kind === "task"
                  ? "Detalhes da tarefa"
                  : "Detalhes do cliente"}
              </h2>
              <button
                type="button"
                aria-label="Fechar formulário"
                onClick={() => setEdit(null)}
              >
                <X />
              </button>
            </div>
            <p className="muted">
              As alterações são salvas neste navegador. Para concluir uma tarefa
              vencida, registre a resolução.
            </p>
            {edit.kind === "task" && (
              <p className="capacity-note">
                {(edit.value as Task).owner || "Sem responsável"} ·{" "}
                {
                  d.tasks.filter(
                    (t) =>
                      t.owner === (edit.value as Task).owner &&
                      t.status !== "Completed" &&
                      t.id !== edit.value.id,
                  ).length
                }{" "}
                outras tarefas em aberto · capacidade planejada {capacity}.
                Confira a capacidade antes de atribuir.
              </p>
            )}
            {Object.entries(edit.value)
              .filter(([k]) => k !== "id")
              .map(([field, value]) => {
                const opts: Record<string, string[]> = {
                  kind: workTypes,
                  owner: ["", ...owners],
                  stage: stages,
                  status: statuses,
                  priority: ["Low", "Medium", "High"],
                  risk: ["Low", "Medium", "High"],
                  classification: ["Internal", "External"],
                };
                const update = (v: string) =>
                  setEdit({ ...edit, value: { ...edit.value, [field]: v } });
                return (
                  <label className="field" key={field}>
                    {fields[field]}
                    {field === "client" ? (
                      <select
                        aria-label="Cliente vinculado"
                        value={value}
                        onChange={(e) => update(e.target.value)}
                      >
                        {d.clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    ) : field === "dependency" ? (
                      <select
                        aria-label="Pré-requisito"
                        value={value}
                        onChange={(e) => update(e.target.value)}
                      >
                        <option value="">Nenhum</option>
                        {d.tasks
                          .filter((t) => t.id !== edit.value.id)
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.title} ·{" "}
                              {d.clients.find((c) => c.id === t.client)?.name} (
                              {pt(t.status)})
                            </option>
                          ))}
                      </select>
                    ) : opts[field] ? (
                      <select
                        aria-label={fields[field]}
                        value={value}
                        onChange={(e) => update(e.target.value)}
                      >
                        {opts[field].map((v) => (
                          <option key={v} value={v}>
                            {v ? pt(v) : "Sem responsável"}
                          </option>
                        ))}
                      </select>
                    ) : field === "notes" || field === "resolution" ? (
                      <textarea
                        aria-label={fields[field]}
                        value={value}
                        onChange={(e) => update(e.target.value)}
                      />
                    ) : (
                      <input
                        aria-label={fields[field]}
                        required={["title", "name", "due", "renewal"].includes(
                          field,
                        )}
                        type={
                          field === "due" || field === "renewal"
                            ? "date"
                            : "text"
                        }
                        value={value}
                        onChange={(e) => update(e.target.value)}
                      />
                    )}
                  </label>
                );
              })}
            {edit.kind === "client" && (
              <>
                <p>
                  Progresso calculado da implantação:{" "}
                  {progress(d, edit.value.id)}%
                </p>
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    const name = (edit.value as Client).name;
                    setEdit(null);
                    navigate("Nexus");
                    setQ(name);
                  }}
                >
                  Ver tarefas do cliente
                </button>
              </>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="button"
                onClick={() => setEdit(null)}
              >
                Cancelar
              </button>
              <button type="submit" className="button primary">
                <Check size={16} />
                Salvar alterações
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
