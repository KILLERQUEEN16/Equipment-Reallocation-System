const labels: Record<string, string> = {
  New: "Novo",
  Onboarding: "Implantação",
  Active: "Ativo",
  Renewal: "Renovação",
  "At Risk": "Em risco",
  Pending: "Pendente",
  "In Progress": "Em andamento",
  Blocked: "Bloqueada",
  Completed: "Concluída",
  Campaign: "Campanha",
  Deliverable: "Entrega",
  "Follow-up": "Acompanhamento",
  Low: "Baixo",
  Medium: "Médio",
  High: "Alto",
  Critical: "Crítico",
  Watch: "Atenção",
  Info: "Informativo",
  Internal: "Interna",
  External: "Externa",
  All: "Todos",
  Evaluated: "Avaliado",
  "Review needed": "Revisão necessária",
  Unavailable: "Indisponível",
};

export const label = (value: string) =>
  Object.hasOwn(labels, value) ? labels[value] : value;
export const number = new Intl.NumberFormat("pt-BR").format;
export const dateLabel = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value.split("-").reverse().join("/")
    : value;
export const dateTime = (value: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(value));
export const daysLabel = (remaining: number) =>
  remaining === 0
    ? "vence hoje"
    : remaining < 0
      ? `${number(-remaining)} ${remaining === -1 ? "dia de atraso" : "dias de atraso"}`
      : `${number(remaining)} ${remaining === 1 ? "dia restante" : "dias restantes"}`;
export const searchKey = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR")
    .trim();

export const demoTitles: Record<string, string> = {
  "Complete onboarding handoff": "Concluir transição da implantação",
  "Approve brand assets": "Aprovar materiais da marca",
  "Configure booking campaign workspace":
    "Configurar ambiente da campanha de reservas",
  "Confirm venue launch checklist":
    "Confirmar lista de verificação do lançamento",
  "Prepare renewal proposal": "Preparar proposta de renovação",
  "Launch school holiday campaign": "Lançar campanha de férias escolares",
  "Deliver birthday booking report":
    "Entregar relatório de reservas para aniversários",
  "Follow up with venue manager": "Fazer acompanhamento com a gerência",
};
export const demoMilestones: Record<string, string> = {
  "Approve venue assets and launch onboarding":
    "Aprovar materiais da unidade e iniciar implantação",
  "Monthly campaign review and venue follow-up":
    "Revisão mensal da campanha e acompanhamento da unidade",
};
export const legacyDemoNotes =
  "Fictional entertainment venue. Coordinate with the venue manager on birthday bookings, local campaigns, and guest acquisition.";
export const demoNotes =
  "Unidade fictícia. Alinhar com a gerência as reservas de aniversários, as campanhas locais e a captação de visitantes.";

export function localizeLegacyAudit(line: string) {
  const raw = line.replace(
    /^((?:AEGIS-05 \| (?:Operator approved|Aprovação registrada) \| )?)(\d{4}-\d{2}-\d{2}T[^ ]+) (?=\|)/,
    (original, prefix, instant) =>
      Number.isFinite(Date.parse(instant))
        ? `${prefix}${dateTime(instant)} `
        : original,
  );
  const tags: Record<string, string> = {
    "Operator approved": "Aprovação registrada",
    "Client updated": "Cliente atualizado",
    Owner: "Responsável",
    Status: "Situação",
    "Due date": "Prazo",
    Dependency: "Dependência",
    "Work type": "Tipo de tarefa",
    Resolution: "Resolução",
    Accountable: "Responsável pela execução",
    Stage: "Etapa",
    Milestone: "Marco",
    Evidence: "Evidências",
    Recommendation: "Recomendação",
  };
  return raw
    .replace(
      /AEGIS-05 \| Operator approved \|/,
      "AEGIS-05 | Aprovação registrada |",
    )
    .replace(
      /(\| |; )(Client updated|Owner|Status|Due date|Dependency|Work type|Resolution|Accountable|Stage|Milestone|Evidence|Recommendation):/g,
      (_, separator, key) => `${separator}${tags[key]}:`,
    )
    .replace(
      "Demo initialized: 320 fictional venues, 15 team members, 120 commitments.",
      "Demonstração iniciada com 320 unidades fictícias, 15 integrantes e 120 tarefas.",
    );
}
