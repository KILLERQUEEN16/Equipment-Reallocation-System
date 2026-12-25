import { english } from "./messages";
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
  language === "en"
    ? value
    : Object.hasOwn(labels, value)
      ? labels[value]
      : value;
const formats = {
  "pt-BR": new Intl.NumberFormat("pt-BR"),
  en: new Intl.NumberFormat("en-US"),
};
export const number = (value: number) => formats[language].format(value);
export const dateLabel = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? language === "en"
      ? new Intl.DateTimeFormat("en-US", {
          dateStyle: "medium",
          timeZone: "UTC",
        }).format(new Date(value))
      : value.split("-").reverse().join("/")
    : value;
export const dateTime = (value: string) =>
  new Intl.DateTimeFormat(language === "en" ? "en-US" : "pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(value));
export const daysLabel = (remaining: number) =>
  language === "en"
    ? remaining === 0
      ? "due today"
      : `${number(Math.abs(remaining))} day${Math.abs(remaining) === 1 ? "" : "s"} ${remaining < 0 ? "overdue" : "remaining"}`
    : remaining === 0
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

function legacyDate(value: string) {
  const trimmed = value.trim();
  const pt = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (pt) return value.replace(trimmed, dateLabel(`${pt[3]}-${pt[2]}-${pt[1]}`));
  if (/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(trimmed)) {
    const parsed = Date.parse(`${trimmed} UTC`);
    if (Number.isFinite(parsed)) {
      return value.replace(trimmed, dateLabel(new Date(parsed).toISOString().slice(0, 10)));
    }
  }
  return value;
}

function legacyLabel(value: string) {
  const trimmed = value.trim();
  const canonical = Object.entries(labels).find(([, pt]) => pt === trimmed)?.[0] ?? trimmed;
  return value.replace(trimmed, label(canonical));
}

/** Render generated due-time phrases from a previously localized snapshot. */
export function localizeEvidenceTiming(value: string) {
  if (language === "pt-BR") {
    return value
      .replace(/(\d+) days? (overdue|remaining)/g, (_, n, state) =>
        daysLabel(state === "overdue" ? -Number(n) : Number(n)),
      )
      .replace(/due today/g, daysLabel(0));
  }
  return value
    .replace(/(\d+) dias? (de atraso|restantes?)/g, (_, n, state) =>
      daysLabel(state === "de atraso" ? -Number(n) : Number(n)),
    )
    .replace(/vence hoje/g, daysLabel(0));
}

export function localizeLegacyAudit(line: string) {
  const raw = line.replace(
    /^((?:AEGIS-05 \| (?:Operator approved|Aprovação registrada) \| )?)(\d{4}-\d{2}-\d{2}T[^ ]+) (?=\|)/,
    (original, prefix, instant) =>
      Number.isFinite(Date.parse(instant))
        ? `${prefix}${dateTime(instant)} `
        : original,
  );
  const tagNames = {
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
    "Observed risk": "Risco observado",
    Reason: "Motivo",
  };
  const tags = new Map(
    Object.entries(tagNames).flatMap(([en, pt]) => [
      [en, language === "en" ? en : pt],
      [pt, language === "en" ? en : pt],
    ]),
  );
  return localizeEvidenceTiming(raw)
    .replace(
      /(\| |; )(Due date|Prazo): ([^|;]+)/g,
      (_, separator, key, values: string) =>
        `${separator}${tags.get(key)}: ${values.split(" → ").map(legacyDate).join(" → ")}`,
    )
    .replace(
      /(\| |; )(Status|Situação|Work type|Tipo de tarefa): ([^|;]+)/g,
      (_, separator, key, values: string) =>
        `${separator}${tags.get(key)}: ${values.split(" → ").map(legacyLabel).join(" → ")}`,
    )
    .replace(
      /AEGIS-05 \| (Operator approved|Aprovação registrada) \|/,
      (_, key) => `AEGIS-05 | ${tags.get(key)} |`,
    )
    .replace(
      /(\| |; )([^:;|]+):/g,
      (segment, separator, key) => tags.has(key) ? `${separator}${tags.get(key)}:` : segment,
    )
    .replace(
      "Demo initialized: 320 fictional venues, 15 team members, 120 commitments.",
      language === "en"
        ? "Demo initialized: 320 fictional venues, 15 team members, 120 commitments."
        : "Demonstração iniciada com 320 unidades fictícias, 15 integrantes e 120 tarefas.",
    );
}

export type Language = "pt-BR" | "en";
let language: Language = "en";
export function setLanguage(value: Language) {
  language = value;
}
export function currentLanguage() {
  return language;
}
export function t(value: string): string {
  return language === "en" && Object.hasOwn(english, value)
    ? english[value]
    : value;
}

/** Localizes generated record labels while retaining the original persisted text. */
export function operationalText(value: string) {
  if (language !== "en") return value;
  if (value === demoNotes) return legacyDemoNotes;
  let text = t(value);
  for (const [canonical, translated] of [
    ...Object.entries(demoTitles),
    ...Object.entries(demoMilestones),
  ]) {
    text = text.replaceAll(translated, canonical);
  }
  const phrases: [RegExp, string][] = [
    [
      /Demonstração iniciada com (\d+) unidades fictícias, (\d+) integrantes e (\d+) tarefas\./g,
      "Demonstration opened with $1 fictional venues, $2 team members and $3 tasks.",
    ],
    [/ · risco (\d+)\/100/g, " · risk $1/100"],
    [/ · risco da tarefa/g, " · task risk"],
    [
      /(\d+) tarefas abertas avaliadas · (\d+) sugestões de atribuição/g,
      "$1 open tasks assessed · $2 proposed assignments",
    ],
    [/(\d+) relatórios recebidos/g, "$1 reports received"],
    [
      /Revise as evidências e aprove a atribuição antes de aplicá-la\./g,
      "Review the evidence and approve the assignment before applying it.",
    ],
    [/Continue acompanhando a operação\./g, "Continue monitoring operations."],
    [
      /Conclua o pré-requisito antes de retomar a tarefa\./g,
      "Complete the prerequisite before resuming the task.",
    ],
    [
      /Fale com (.+?), resolva os pré-requisitos e registre o desfecho\./g,
      "Contact $1, resolve prerequisites and record the outcome.",
    ],
    [/cadeia de pré-requisitos:/g, "prerequisite chain:"],
    [
      /tarefas do responsável na mesma data/g,
      "owner tasks with the same deadline",
    ],
    [
      /Antecipe o pré-requisito ou combine um novo prazo para a tarefa\./g,
      "Move the prerequisite earlier or agree a new deadline for the task.",
    ],
    [
      /Confirme o responsável e o andamento antes do vencimento\./g,
      "Confirm the owner and progress before the deadline.",
    ],
    [
      /Revise com o responsável a carga de trabalho para essa data\./g,
      "Review the workload on that date with the owner.",
    ],
    [/(\d+)\/100 de saúde/g, "health $1/100"],
    [/tarefas de implantação vencidas/g, "overdue onboarding tasks"],
    [/incidentes em aberto/g, "open incidents"],
    [/entregas concluídas/g, "completed deliveries"],
    [/renovação:/g, "renewal:"],
    [/risco registrado/g, "recorded risk"],
    [/tarefa bloqueada/g, "blocked task"],
    [/Sem fatores de risco com pontuação/g, "No scored risk factors"],
    [
      /Confirme o andamento com o responsável pelo cliente\./g,
      "Check progress with the client owner.",
    ],
    [/Revise a atribuição para (.+?)\./g, "Review assignment to $1."],
    [
      /Consulte o resultado no histórico de atividades\./g,
      "Review the result in activity history.",
    ],
    [/Dados válidos para cópia/g, "Records ready for backup"],
    [/registros de auditoria/g, "audit records"],
    [/Tarefa sem responsável/g, "Unassigned task"],
    [/Sem responsável/g, "Unassigned"],
    [/Não definido\b/g, "Not set"],
    [/(\d+) tarefas em aberto com o novo responsável no momento da aprovação\./g,
      "$1 open tasks for the new owner at approval."],
    [/^Aviso de capacidade: (.+) já atingiu o limite de (\d+) tarefas em aberto\.$/,
      "Capacity limit: $1 already has $2 open tasks."],
    [/^A mudança deixaria pré-requisitos em aberto na tarefa concluída “(.+)”\.$/,
      "This change would leave open prerequisites for the completed task “$1”."],

    [
      /^(\S+) tarefas em aberto, (\S+) vencidas e (\S+) com prazo nos próximos 7 dias\.$/gm,
      "$1 open tasks, $2 overdue and $3 due within seven days.",
    ],
    [
      /(\d+) incidentes consolidados\. (\d+) de prioridade alta\./g,
      "$1 consolidated incidents. $2 high-priority.",
    ],
    [
      /Outros (\d+) incidentes na Central de riscos\./g,
      "$1 other incidents in the Risk center.",
    ],
    [
      /LAZARUS UL-001 — RESUMO OPERACIONAL/g,
      "LAZARUS UL-001 — OPERATIONAL BRIEFING",
    ],
    [/Dados de demonstração/g, "Demonstration data"],
    [/PRIORIDADES DA OPERAÇÃO/g, "OPERATIONAL PRIORITIES"],
    [
      /Atribua a (.+?): (\d+) em aberto \+ (\d+) reservadas → (\d+)\/(\d+) após esta atribuição\./g,
      "Assign $1: $2 open + $3 reserved → $4/$5 after assignment.",
    ],
    [
      /(\d+) com o mesmo prazo e (\d+) entregas registradas deste tipo\./g,
      "$1 with the same deadline and $2 recorded deliveries of this type.",
    ],
    [
      /Aprovar o responsável ([^·.]+?) para ([^·.]+)\./g,
      "Approve $1 as owner of $2.",
    ],
    [/Resolver “/g, "Resolve “"],
    [/ · prazo /g, " · due "],
    [/sem responsável/gi, "unassigned"],
    [
      /Revalidar a entrega para (.+?) com base no prazo de (.+?)\./g,
      "Review delivery for $1 against the deadline on $2.",
    ],
    [
      /Replanejar o prazo: o último pré-requisito conhecido vence em (.+?), (\d+) dia\(s\) após a entrega\./g,
      "Reschedule: the latest known prerequisite is due on $1, $2 day(s) after delivery.",
    ],
    [/Aprovação registrada pelo AEGIS-05\./g, "Approval recorded by AEGIS-05."],
    [/ passa a responder por /g, " now owns "],
    [/pontos brutos/g, "raw points"],
    [/pontos de risco de renovação/g, "renewal risk points"],
    [
      /pré-requisito vence na mesma data ou depois da tarefa/g,
      "prerequisite due on or after task deadline",
    ],
    [/pré-requisitos pendentes/g, "unresolved prerequisites"],
    [/pré-requisito pendente/g, "unresolved prerequisite"],
    [/prioridade alta/g, "high priority"],
    [/prioridade média/g, "medium priority"],
    [/prioridade baixa/g, "low priority"],
    [/^(.*) tem (\d+\/\d+) tarefas em aberto e (\d+) com o mesmo prazo/g,
      "$1 has $2 open tasks and $3 with the same deadline"],
    [/(\d+) tarefas do responsável ·/g, "$1 tasks assigned to the owner ·"],
    [/\. Risco (\d+) → (\d+)\/100\./g, ". Risk $1 → $2/100."],
    [/Dados inválidos para cópia/g, "Invalid backup data"],
    [/carga do responsável/g, "owner workload"],
    [/saúde do cliente/g, "client health"],
    [/ · saúde /g, " · health "],
    [
      /tarefas do responsável com o mesmo prazo/g,
      "owner tasks with the same deadline",
    ],
    [/venceu em /g, "was due on "],
    [/vence em /g, "is due on "],
    [/ está sem responsável\./g, " has no owner."],
    [
      / depende da resolução de um bloqueio\./g,
      " has an unresolved dependency.",
    ],
    [
      / tem tarefas de implantação vencidas\./g,
      " has overdue onboarding tasks.",
    ],
    [/ tem renovação em /g, " renews on "],
    [
      / tem (\d+) tarefas em aberto para uma capacidade de (\d+)\./g,
      " has $1 open tasks against capacity $2.",
    ],
    [/Entrega vencida/g, "Overdue delivery"],
    [/Prazo próximo/g, "Approaching deadline"],
    [/Dependência pendente/g, "Unresolved dependency"],
    [/Implantação atrasada/g, "Overdue onboarding"],
    [/Renovação próxima/g, "Approaching renewal"],
    [/Equipe acima da capacidade/g, "Team above capacity"],
    [
      /Defina um responsável, resolva os pré-requisitos e combine um novo prazo\./g,
      "Assign an owner, resolve prerequisites and agree on a new deadline.",
    ],
    [
      /Confirme o andamento com o responsável\./g,
      "Review progress with the owner.",
    ],
    [
      /Revise as tarefas vencidas e ajuste o prazo de transição\./g,
      "Review overdue tasks and reschedule the handover.",
    ],
    [
      /Agende uma conversa sobre a renovação com o responsável\./g,
      "Schedule a renewal review with the owner.",
    ],
    [
      /Revise as atribuições e redistribua as prioridades\./g,
      "Review assignments and redistribute priorities.",
    ],
    [/Ação: /g, "Action: "],
  ];
  for (const [pattern, replacement] of phrases)
    text = text.replace(pattern, replacement);
  return text;
}
