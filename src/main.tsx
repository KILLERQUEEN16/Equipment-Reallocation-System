import {
  AuditRecord,
  auditRows,
  exportAudit,
  historyText,
} from "./AuditHistory";
import { operationalText } from "./locale";
import { setLanguage, type Language } from "./locale";
import { t as tr } from "./locale";
import { airtableCsv } from "./airtable";
import { Dashboard } from "./Dashboard";
import { useDialogFocus } from "./useDialogFocus";
import {
  matchesTaskWindow,
  operationalBriefing,
  operationalOverview,
  taskWindows,
} from "./overview";
import { Navigation, type Page } from "./Navigation";
import { dateLabel, label as pt, number, searchKey } from "./locale";
import {
  loadWorkspace,
  normalizeDemoText,
  persistWorkspace,
  saveClient,
  saveTask,
} from "./workspace";
import { About } from "./About";
import { evaluate, type Level } from "./intelligence/core";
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
  Command,
  X,
  Menu,
  Check,
  Upload,
} from "lucide-react";
import {
  seed,
  date,
  progress,
  csv,
  owners,
  stages,
  statuses,
  workTypes,
  capacity,
  type Alert,
  type Data,
  type Client,
  type Task,
} from "./model";
import "./style.css";
import "./enterprise.css";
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
  const [language, setUiLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem("lazarus-language") === "pt-BR"
        ? "pt-BR"
        : "en";
    } catch {
      return "en";
    }
  });
  setLanguage(language);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = `Lazarus UL-001 · ${language === "en" ? "Operations coordination" : "Coordenação operacional"}`;
    try {
      localStorage.setItem("lazarus-language", language);
    } catch {}
  }, [language]);

  const [loaded] = useState(() =>
    loadWorkspace({ getItem: (key) => window.localStorage.getItem(key) }),
  );
  const [d, setD] = useState<Data>(loaded.data);
  const [incidentTask, setIncidentTask] = useState("");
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
  useDialogFocus(Boolean(edit || reset), () => {
    if (edit) setEdit(null);
    else setReset(false);
  });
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
  const [manualRuns, setManualRuns] = useState(0);
  const run = useMemo(
    () => ({
      at: new Date().toISOString(),
      report: evaluate(d, operatingDate),
      manual: manualRuns,
    }),
    [d, operatingDate, manualRuns, language],
  );
  const report = run.report;
  const [runs, setRuns] = useState<(typeof run)[]>([]);
  useEffect(() => {
    setRuns((current) =>
      current[0] === run ? current : [run, ...current].slice(0, 12),
    );
  }, [run]);
  const executive = useMemo(
    () => operationalBriefing(d, report, level),
    [d, report, level],
  );
  const {
    counts: m,
    alerts,
    priorities,
  } = useMemo(() => operationalOverview(d, report), [d, report]);
  const urgent = priorities.filter((alert) => alert.severity === "High");
  const history = auditRows(d);
  const activity = history.filter((row) =>
    searchKey(historyText(row)).includes(searchKey(q)),
  );
  function save(next: Data, replace = false) {
    try {
      persistWorkspace(localStorage, d, next, replace);
      setD(next);
      return true;
    } catch (error) {
      setNotice(
        error instanceof Error && error.name !== "QuotaExceededError"
          ? operationalText(error.message)
          : tr("Armazenamento indisponível. Exporte uma cópia dos dados."),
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
  function navigate(p: Page, initialFilter = "All") {
    setPage(p);
    setIncidentTask("");
    setQ("");
    setFilter(initialFilter);
    setWorkType("All");
    setOwnerFilter("All");
    setLimit(24);
    setMobile(false);
    window.scrollTo(0, 0);
  }
  function openIncident(kind: Alert["kind"], id: string) {
    if (kind !== "task") return jump(kind, id);
    navigate("Intelligence");
    setIncidentTask(id);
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
        setNotice(tr("Alterações salvas."));
      }
    } catch (error) {
      setNotice(
        error instanceof Error
          ? operationalText(error.message)
          : tr("Não foi possível salvar as alterações."),
      );
    }
  }
  const tasks = d.tasks.filter(
    (t) =>
      searchKey(
        t.title +
          " " +
          operationalText(t.title) +
          " " +
          t.owner +
          " " +
          d.clients.find((c) => c.id === t.client)?.name,
      ).includes(searchKey(q)) &&
      matchesTaskWindow(t, filter, operatingDate) &&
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
  const notification = notice ? (
    <div className="toast" role="status" aria-live="polite">
      <span>{operationalText(notice)}</span>
      <button
        type="button"
        aria-label={tr("Dispensar aviso")}
        onClick={() => setNotice("")}
      >
        <X size={16} />
      </button>
    </div>
  ) : null;
  return (
    <div className="shell">
      <header className="workspace-header">
        <button
          className="mobile-menu workspace-menu"
          type="button"
          aria-label={tr("Abrir menu")}
          aria-expanded={mobile}
          aria-controls="workspace-navigation"
          onClick={() => setMobile(!mobile)}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <a
          className="workspace-brand"
          href="#"
          onClick={(event) => {
            event.preventDefault();
            navigate("Core");
          }}
        >
          <span className="workspace-mark" aria-hidden="true" />
          <span className="workspace-wordmark">Lazarus</span>
          <code>UL-001</code>
        </a>
        <div className="workspace-context">
          <time dateTime={operatingDate}>{dateLabel(operatingDate)}</time>
          <span>{tr("Dados de demonstração")}</span>
        </div>
          <label className="locale-control">
            <span>{tr("Idioma")}</span>
            <select
              aria-label={tr("Idioma")}
              value={language}
              onChange={(event) =>
                setUiLanguage(event.target.value as Language)
              }
            >
              <option value="pt-BR">PT-BR</option>
              <option value="en">English</option>
            </select>
          </label>
      </header>
      <Navigation
        page={page}
        mobile={mobile}
        navigate={navigate}
        alertCount={alerts.length}
      />
      <div className="main">
        <main>
          {!edit && !reset && notification}
          <div className="page-heading">
            <div>
              <h1>
                {page === "Core"
                  ? tr("Painel de operações")
                  : page === "Intelligence"
                    ? tr("Inteligência operacional")
                    : page === "Atlas"
                      ? tr("Carteira de clientes")
                      : page === "Nexus"
                        ? tr("Tarefas operacionais")
                        : page === "Sentinel"
                          ? tr("Riscos operacionais")
                          : page === "Oracle"
                            ? tr("Resumo diário da operação")
                            : page === "History"
                              ? tr("Histórico de decisões")
                              : page === "About"
                                ? tr("Sobre o Lazarus UL-001")
                                : tr("Dados e configurações")}
              </h1>
              <p>
                {page === "Core"
                  ? tr("Acompanhe tarefas, prazos e pontos de atenção.")
                  : page === "Intelligence"
                    ? tr(
                        "Revise os indicadores dos núcleos e as propostas de intervenção.",
                      )
                    : page === "Atlas"
                      ? tr("Acompanhe implantação, marcos e renovações.")
                      : page === "Nexus"
                        ? tr("Organize responsáveis, prazos e dependências.")
                        : page === "Sentinel"
                          ? tr("Alertas calculados com os dados da operação.")
                          : page === "Oracle"
                            ? tr(
                                "Prioridades, prazos e acompanhamento de clientes.",
                              )
                            : page === "History"
                              ? tr(
                                  "Consulte responsáveis, decisões e resultados.",
                                )
                              : page === "About"
                                ? tr("A origem e os princípios do sistema.")
                                : tr(
                                    "Exporte, restaure ou redefina os dados desta operação.",
                                  )}
              </p>
            </div>
            {page === "Core" ? (
              <button className="button" onClick={() => navigate("Oracle")}>
                {tr("Resumo diário")}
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
                {page === "Atlas" ? tr("Novo cliente") : tr("Nova tarefa")}
              </button>
            ) : null}
          </div>
          {demo && block && (page === "Settings" || guide) && (
            <button
              onClick={() => setGuide(!guide)}
              className="button demo-toggle"
            >
              {guide ? tr("Ocultar guia") : tr("Iniciar demonstração")}
            </button>
          )}
          {guide && (
            <details className="panel guide" open>
              <summary>{tr("Modo demonstração")}</summary>
              <h3>{tr("Fluxo guiado · Skybound Trampoline Park")}</h3>
              <ol>
                <li className={demo?.due && demo.due < date() ? "done" : ""}>
                  {tr("Identifique a tarefa de implantação vencida.")}{" "}
                  <button onClick={() => jump("task", "t0")}>
                    {tr("Abrir tarefa")}
                  </button>
                </li>
                <li>
                  {tr("Confira a causa e a ação recomendada.")}{" "}
                  <button onClick={() => navigate("Sentinel")}>
                    {tr("Ver riscos")}
                  </button>
                </li>
                <li className={demo?.owner ? "done" : ""}>
                  {tr("Defina um responsável e salve.")}
                </li>
                <li className={block?.status === "Completed" ? "done" : ""}>
                  {tr("Conclua “Aprovar materiais da marca”.")}{" "}
                  <button onClick={() => jump("task", "t1")}>
                    {tr("Abrir pré-requisito")}
                  </button>
                </li>
                <li className={demo?.status === "Completed" ? "done" : ""}>
                  {tr("Conclua a tarefa e registre a resolução.")}{" "}
                  <button onClick={() => jump("task", "t0")}>
                    {tr("Voltar à tarefa")}
                  </button>
                </li>
                <li>
                  {tr("Acompanhe o progresso:")} <b>{progress(d, "c0")}%</b>{" "}
                  {tr("· tarefas em aberto:")} <b>{m.open}</b>{" "}
                  {tr("· vencidas:")} <b>{m.overdue}</b>.{" "}
                  <button onClick={() => navigate("Core")}>
                    {tr("Ver painel")}
                  </button>
                </li>
              </ol>
            </details>
          )}
          {page === "Core" && (
            <Dashboard
              data={d}
              counts={m}
              urgent={urgent}
              today={operatingDate}
              navigate={navigate}
              openTask={openTask}
              jump={openIncident}
            />
          )}
          {(page === "Atlas" || page === "Nexus") && (
            <>
              <div className="toolbar">
                <label className="search">
                  <Search size={17} />
                  <input
                    aria-label={tr("Buscar registros")}
                    placeholder={
                      page === "Atlas"
                        ? tr("Buscar clientes…")
                        : tr("Buscar tarefas…")
                    }
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </label>
                <select
                  aria-label={tr("Filtrar registros")}
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value);
                    setLimit(24);
                  }}
                >
                  {[
                    "All",
                    ...(page === "Atlas"
                      ? stages
                      : [...Object.keys(taskWindows), ...statuses]),
                  ].map((x) => (
                    <option key={x} value={x}>
                      {Object.hasOwn(taskWindows, x)
                        ? tr(taskWindows[x as keyof typeof taskWindows])
                        : pt(x)}
                    </option>
                  ))}
                </select>
                {page === "Nexus" && (
                  <>
                    <select
                      aria-label={tr("Filtrar por tipo")}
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
                      aria-label={tr("Filtrar por responsável")}
                      value={ownerFilter}
                      onChange={(e) => {
                        setOwnerFilter(e.target.value);
                        setLimit(24);
                      }}
                    >
                      <option value="All">{tr("Todos os responsáveis")}</option>
                      <option value="">{tr("Sem responsável")}</option>
                      {owners.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </>
                )}
                {page === "Nexus" && (
                  <button className="button" onClick={() => setKanban(!kanban)}>
                    {kanban ? tr("Exibir lista") : tr("Exibir quadro")}
                  </button>
                )}
                <button
                  className="button"
                  onClick={() =>
                    download(
                      page.toLowerCase() + ".csv",
                      airtableCsv(d, page === "Atlas" ? "clients" : "tasks"),
                      "text/csv",
                    )
                  }
                >
                  <Download size={15} />
                  {tr("Exportar CSV")}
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
                      <div className="client-name">
                        <h2>{c.name}</h2>
                        <p>{c.owner}</p>
                      </div>
                      <span className="client-stage">{pt(c.stage)}</span>
                      <div className="client-onboarding">
                        <div className="client-progress">
                          <span>{tr("Progresso da implantação")}</span>
                          <b>{progress(d, c.id)}%</b>
                        </div>
                        <div className="bar">
                          <i style={{ width: progress(d, c.id) + "%" }} />
                        </div>
                      </div>
                      <dl>
                        <dt>{tr("Próximo marco")}</dt>
                        <dd>
                          {c.milestone
                            ? operationalText(c.milestone)
                            : tr("Não definido")}
                        </dd>
                        <dt>{tr("Renovação")}</dt>
                        <dd>
                          {dateLabel(c.renewal)}{" "}
                          <span
                            className={c.risk === "High" ? "amber" : "muted"}
                          >
                            {" "}
                            {tr("· Risco")}{" "}
                            {pt(c.risk).toLocaleLowerCase(language)}
                          </span>
                        </dd>
                      </dl>
                      <ArrowUpRight
                        className="client-open"
                        size={16}
                        aria-hidden="true"
                      />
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
                              {tr("Prioridade")}{" "}
                              {pt(t.priority)
                                .toLocaleLowerCase("pt-BR")
                                .replace(/o$/, "a")}
                            </span>
                            <h3>{operationalText(t.title)}</h3>
                            <p>
                              {d.clients.find((c) => c.id === t.client)?.name}
                            </p>
                            <small>
                              {t.owner || tr("Sem responsável")} ·{" "}
                              {dateLabel(t.due)}
                            </small>
                          </button>
                        ))}
                    </section>
                  ))}
                </div>
              ) : (
                <section className="panel table-wrap operational-table">
                  <table>
                    <thead>
                      <tr>
                        <th>{tr("Tarefa / cliente")}</th>
                        <th>{tr("Responsável")}</th>
                        <th>{tr("Prazo")}</th>
                        <th>{tr("Prioridade")}</th>
                        <th>{tr("Situação")}</th>
                        <th>{tr("Tipo")}</th>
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
                          <td data-label={tr("Tarefa / cliente")}>
                            <strong>{operationalText(t.title)}</strong>
                            <small>
                              {d.clients.find((c) => c.id === t.client)?.name}
                            </small>
                            {t.dependency && (
                              <small className="dependency-label">
                                {tr("Depende de:")}{" "}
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
                          <td data-label={tr("Responsável")}>
                            <span
                              className={
                                t.owner
                                  ? "owner-label"
                                  : "owner-label unassigned"
                              }
                            >
                              {t.owner || tr("Sem responsável")}
                            </span>
                          </td>
                          <td
                            data-label={tr("Prazo")}
                            className={
                              t.due < operatingDate && t.status !== "Completed"
                                ? "amber"
                                : ""
                            }
                          >
                            {dateLabel(t.due)}
                          </td>
                          <td data-label={tr("Prioridade")}>
                            <span
                              className={
                                "badge priority-" + t.priority.toLowerCase()
                              }
                            >
                              {pt(t.priority)}
                            </span>
                          </td>
                          <td data-label={tr("Situação")}>
                            <span
                              className={
                                "badge status-" +
                                t.status.toLowerCase().replace(" ", "-")
                              }
                            >
                              {pt(t.status)}
                            </span>
                          </td>
                          <td data-label={tr("Tipo")}>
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
                  {tr("Exibindo")}{" "}
                  {Math.min(limit, (page === "Atlas" ? clients : tasks).length)}{" "}
                  {tr("de")} {(page === "Atlas" ? clients : tasks).length}{" "}
                  {tr("registros encontrados")}
                </span>
                {(page === "Atlas" ? clients : tasks).length > limit && (
                  <button
                    className="button"
                    onClick={() => setLimit(limit + 24)}
                  >
                    {tr("Mostrar mais 24")}
                  </button>
                )}
              </div>
              {(page === "Atlas" ? clients : tasks).length === 0 && (
                <p className="empty">
                  {tr(
                    "Nenhum registro encontrado. Ajuste a busca ou o filtro.",
                  )}
                </p>
              )}
            </>
          )}
          {page === "Intelligence" && (
            <IntelligencePanel
              initialTaskId={incidentTask}
              key={incidentTask}
              data={d}
              report={report}
              executedAt={run.at}
              runHistory={runs}
              execute={() => setManualRuns((count) => count + 1)}
              level={level}
              setLevel={setLevel}
              commit={commitIntervention}
              openTask={(id) => {
                const task = d.tasks.find((item) => item.id === id);
                if (task) openTask(task);
              }}
            />
          )}
          {page === "Sentinel" && (
            <>
              <div className="rule-note">
                <ShieldAlert size={18} /> {alerts.length}
                {tr("alertas ativos calculados com os dados atuais.")}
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
                        {a.score !== undefined && a.score >= 75
                          ? tr("Incidente crítico")
                          : a.severity === "High"
                            ? tr("Prioridade alta")
                            : tr("Prioridade média")}
                      </span>
                      <ShieldAlert size={19} />
                    </div>
                    <h2>{operationalText(a.title)}</h2>
                    <p>{operationalText(a.cause)}</p>
                    {a.reasons.length > 1 && (
                      <small>
                        {a.reasons.map(operationalText).join(" · ")}
                      </small>
                    )}
                    {a.score !== undefined && (
                      <small>
                        {a.rawScore}
                        {tr("pontos brutos ·")}
                        {a.score}
                        {tr("/100 normalizado")}
                      </small>
                    )}
                    <div className="recommendation">
                      <small>{tr("Ação recomendada")}</small>
                      <p>{operationalText(a.action)}</p>
                    </div>
                    <button
                      className="button"
                      onClick={() => openIncident(a.kind, a.target)}
                    >
                      {a.kind === "task"
                        ? tr("Revisar incidente")
                        : tr("Abrir cliente")}
                      <ArrowUpRight size={15} />
                    </button>
                  </section>
                ))}
              </div>
              {alerts.length > limit && (
                <button className="button" onClick={() => setLimit(limit + 24)}>
                  {tr("Mostrar mais riscos (")}
                  {alerts.length - limit}
                  {tr("restantes)")}
                </button>
              )}
              {!alerts.length && <p>{tr("Nenhum risco operacional ativo.")}</p>}
            </>
          )}
          {page === "Oracle" && (
            <section className="panel briefing">
              <div className="panel-heading">
                <h2>
                  <Sparkles size={18} />
                  {tr("Resumo operacional")}
                </h2>
                <button
                  className="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        operationalText(executive),
                      );
                      setNotice(tr("Resumo copiado."));
                    } catch {
                      setNotice(
                        tr(
                          "Área de transferência indisponível. Selecione e copie o texto do resumo.",
                        ),
                      );
                    }
                  }}
                >
                  {tr("Copiar resumo")}
                </button>
              </div>
              <pre>{operationalText(executive)}</pre>
              {priorities[0] && (
                <button
                  className="button primary"
                  onClick={() => openIncident(priorities[0].kind, priorities[0].target)}
                >
                  {tr("Revisar primeira prioridade")}
                  <ArrowUpRight size={15} />
                </button>
              )}
            </section>
          )}
          {page === "History" && (
            <section className="panel history">
              <div className="panel-heading">
                <h2>
                  {tr("Trilha de decisões ·")}
                  {number(history.length)}
                  {tr("eventos")}
                </h2>
                <button
                  className="button"
                  onClick={() =>
                    download("activity.csv", csv(exportAudit(d)), "text/csv")
                  }
                >
                  {tr("Exportar histórico em CSV")}
                </button>
              </div>
              <label className="search">
                <Search size={17} />
                <input
                  aria-label={tr("Buscar atividade")}
                  placeholder={tr(
                    "Buscar cliente, tarefa, responsável ou resolução…",
                  )}
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setLimit(24);
                  }}
                />
              </label>
              {activity.slice(0, limit).map((a, i) => (
                <AuditRecord
                  key={a.kind === "event" ? a.event.id : i}
                  row={a}
                />
              ))}
              {activity.length > limit && (
                <button className="button" onClick={() => setLimit(limit + 24)}>
                  {tr("Mostrar mais eventos")}
                </button>
              )}
            </section>
          )}
          {page === "About" && <About />}
          {page === "Settings" && (
            <section className="panel settings">
              <h2>{tr("Exportação e restauração")}</h2>
              <p>
                {tr(
                  "Os dados de demonstração são fictícios. Exporte uma cópia antes de limpar o armazenamento deste navegador.",
                )}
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
                  {tr("Exportar cópia JSON")}
                </button>
                <label className="button">
                  <Upload size={16} />
                  {tr("Restaurar JSON")}
                  <input
                    aria-label={tr("Restaurar cópia JSON")}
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
                          setNotice(tr("Cópia restaurada."));
                      } catch {
                        setNotice(
                          tr(
                            "Cópia inválida. Os registros existentes foram preservados.",
                          ),
                        );
                      }
                      e.target.value = "";
                    }}
                  />
                </label>
                <button
                  className="button"
                  onClick={() =>
                    download("clients.csv", airtableCsv(d, "clients"), "text/csv")
                  }
                >
                  {tr("Clientes em CSV")}
                </button>
                <button
                  className="button"
                  onClick={() =>
                    download("tasks.csv", airtableCsv(d, "tasks"), "text/csv")
                  }
                >
                  {tr("Tarefas em CSV")}
                </button>
              </div>
              <h2>{tr("Reiniciar a demonstração")}</h2>
              <p>
                {tr(
                  "A redefinição substitui todos os registros locais por 320 unidades fictícias, 15 integrantes e 120 tarefas. Os prazos são recalculados a partir da data de hoje.",
                )}
              </p>
              <button className="button danger" onClick={() => setReset(true)}>
                <RotateCcw size={16} />
                {tr("Redefinir demonstração")}
              </button>
              <h2>Awakening 0.2.2 · UL-001</h2>
              <p>
                {tr(
                  "Aplicação demonstrativa com dados locais. Consulte a documentação para importar o CSV no Airtable.",
                )}
              </p>
            </section>
          )}
          <footer>
            <span>
              Lazarus <code>UL-001</code> <b>· Awakening 0.2.2</b>
            </span>
            <span>
              {tr("Dados fictícios · Armazenamento local")}
            </span>
          </footer>
        </main>
      </div>
      {reset && (
        <div className="overlay">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={tr("Confirmar redefinição")}
          >
            {notification}
            <h2>{tr("Redefinir os dados de demonstração?")}</h2>
            <p>
              {tr(
                "Esta ação substitui os clientes e as tarefas deste navegador. Exporte uma cópia para conservar seus dados.",
              )}
            </p>
            <div className="toolbar">
              <button className="button" onClick={() => setReset(false)}>
                {tr("Cancelar")}
              </button>
              <button
                className="button danger"
                onClick={() => {
                  if (save(seed(), true)) {
                    setReset(false);
                    setGuide(true);
                    navigate("Core");
                    setNotice(tr("Demonstração restaurada."));
                  }
                }}
              >
                {tr("Confirmar redefinição")}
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
              edit.kind === "task" ? tr("Editar tarefa") : tr("Editar cliente")
            }
            onSubmit={submit}
          >
            {notification}
            <div className="panel-heading">
              <h2>
                {edit.kind === "task"
                  ? tr("Detalhes da tarefa")
                  : tr("Detalhes do cliente")}
              </h2>
              <button
                type="button"
                aria-label={tr("Fechar formulário")}
                onClick={() => setEdit(null)}
              >
                <X />
              </button>
            </div>
            <p className="muted">
              {tr(
                "As alterações são salvas neste navegador. Para concluir uma tarefa vencida, registre a resolução.",
              )}
            </p>
            {edit.kind === "task" && (
              <p className="capacity-note">
                {(edit.value as Task).owner || tr("Sem responsável")} ·{" "}
                {
                  d.tasks.filter(
                    (t) =>
                      t.owner === (edit.value as Task).owner &&
                      t.status !== "Completed" &&
                      t.id !== edit.value.id,
                  ).length
                }{" "}
                {tr("outras tarefas em aberto · capacidade planejada")}
                {capacity}
                {tr(". Confira a capacidade antes de atribuir.")}
              </p>
            )}
            {edit.kind === "task" && (edit.value as Task).dependency && (
              <button
                className="button"
                type="button"
                onClick={() => {
                  const prerequisite = d.tasks.find(
                    (item) => item.id === (edit.value as Task).dependency,
                  );
                  if (prerequisite) openTask(prerequisite);
                }}
              >
                {tr("Consultar pré-requisito salvo")}
              </button>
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
                    {tr(fields[field])}
                    {field === "client" ? (
                      <select
                        aria-label={tr("Cliente vinculado")}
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
                        aria-label={tr("Pré-requisito")}
                        value={value}
                        onChange={(e) => update(e.target.value)}
                      >
                        <option value="">{tr("Nenhum")}</option>
                        {d.tasks
                          .filter((t) => t.id !== edit.value.id)
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {operationalText(t.title)} ·{" "}
                              {d.clients.find((c) => c.id === t.client)?.name} (
                              {pt(t.status)})
                            </option>
                          ))}
                      </select>
                    ) : opts[field] ? (
                      <select
                        aria-label={tr(fields[field])}
                        value={value}
                        onChange={(e) => update(e.target.value)}
                      >
                        {opts[field].map((v) => (
                          <option key={v} value={v}>
                            {v ? pt(v) : tr("Sem responsável")}
                          </option>
                        ))}
                      </select>
                    ) : field === "notes" || field === "resolution" ? (
                      <textarea
                        aria-label={tr(fields[field])}
                        value={field === "notes" ? operationalText(value) : value}
                        onChange={(e) => update(e.target.value)}
                      />
                    ) : (
                      <input
                        aria-label={tr(fields[field])}
                        required={["title", "name", "due", "renewal"].includes(
                          field,
                        )}
                        type={
                          field === "due" || field === "renewal"
                            ? "date"
                            : "text"
                        }
                        value={field === "title" || field === "milestone" ? operationalText(value) : value}
                        onChange={(e) => update(e.target.value)}
                      />
                    )}
                  </label>
                );
              })}
            {edit.kind === "client" && (
              <>
                <p>
                  {tr("Progresso calculado da implantação:")}{" "}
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
                  {tr("Ver tarefas do cliente")}
                </button>
              </>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="button"
                onClick={() => setEdit(null)}
              >
                {tr("Cancelar")}
              </button>
              <button type="submit" className="button primary">
                <Check size={16} />
                {tr("Salvar alterações")}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
