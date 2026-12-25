import { Info, Settings2 } from "lucide-react";
import { t as tr } from "./locale";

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
  "Core",
  "Atlas",
  "Nexus",
  "Sentinel",
  "Intelligence",
  "Oracle",
  "History",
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
    <div
      className={mobile ? "workspace-nav is-open" : "workspace-nav"}
      id="workspace-navigation"
    >
      <nav className="workspace-tabs" aria-label={tr("Navegação principal")}>
        {operations.map((id) => (
          <button
            key={id}
            type="button"
            aria-current={page === id ? "page" : undefined}
            onClick={() => navigate(id)}
          >
            {tr(pageNames[id])}
            {id === "Sentinel" && alertCount > 0 && (
              <span className="workspace-alert-count" aria-hidden="true">
                {alertCount}
              </span>
            )}
          </button>
        ))}
      </nav>
      <nav className="workspace-utilities" aria-label={tr("Configuração")}>
        {([
          ["Settings", Settings2],
          ["About", Info],
        ] as const).map(([id, Icon]) => (
          <button
            key={id}
            type="button"
            aria-current={page === id ? "page" : undefined}
            onClick={() => navigate(id)}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{tr(pageNames[id])}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
