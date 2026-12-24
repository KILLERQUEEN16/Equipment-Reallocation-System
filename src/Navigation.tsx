import { t as tr } from "./locale";
import {
  Activity,
  CheckSquare,
  Download,
  Info,
  LayoutDashboard,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";

export const pageNames = {
  Core: "Visão geral",
  Intelligence: "Central de inteligência",
  Atlas: "Clientes",
  Nexus: "Tarefas",
  Sentinel: "Central de riscos",
  Oracle: "Resumo diário",
  History: "Histórico de atividades",
  Settings: "Dados e configurações",
  About: "Sobre",
};
export type Page = keyof typeof pageNames;

const operations = [
  ["Core", LayoutDashboard],
  ["Intelligence", Activity],
  ["Atlas", Users],
  ["Nexus", CheckSquare],
  ["Sentinel", ShieldAlert],
  ["Oracle", Sparkles],
  ["History", Activity],
] as const;

export function Navigation({
  page,
  mobile,
  navigate,
  alertCount,
}: {
  page: Page;
  mobile: boolean;
  navigate: (page: Page) => void;
  alertCount: number;
}) {
  return (
    <aside
      className={mobile ? "sidebar show" : "sidebar"}
      id="workspace-navigation"
    >
      <a
        className="brand"
        href="#"
        onClick={(event) => {
          event.preventDefault();
          navigate("Core");
        }}
      >
        <span className="logo" aria-hidden="true">
          L
        </span>
        <span>
          LAZARUS<small>{tr("UL-001 · OPERAÇÕES")}</small>
        </span>
      </a>
      <div className="nav-label">{tr("OPERAÇÃO")}</div>
      <nav aria-label={tr("Navegação principal")}>
        {operations.map(([id, Icon]) => (
          <button
            key={id}
            type="button"
            className={page === id ? "nav active" : "nav"}
            aria-current={page === id ? "page" : undefined}
            onClick={() => navigate(id)}
          >
            <Icon size={18} />
            {tr(pageNames[id])}
            {id === "Sentinel" && alertCount > 0 && (
              <span className="count" aria-hidden="true">
                {alertCount}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <nav aria-label={tr("Configuração")}>
          {(
            [
              ["Settings", Download],
              ["About", Info],
            ] as const
          ).map(([id, Icon]) => (
            <button
              key={id}
              type="button"
              className={page === id ? "nav active" : "nav"}
              aria-current={page === id ? "page" : undefined}
              onClick={() => navigate(id)}
            >
              <Icon size={17} />
              {tr(pageNames[id])}
            </button>
          ))}
        </nav>
        <div className="release-note">
          <b>Awakening</b>
          <span>0.2.1</span>
          <small>{tr("Dados salvos neste navegador")}</small>
        </div>
      </div>
    </aside>
  );
}
