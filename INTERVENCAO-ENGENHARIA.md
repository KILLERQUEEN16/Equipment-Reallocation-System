# Lazarus UL-001 · intervenção crítica · Awakening 0.2.1

A revisão anterior está preservada em `fallback/pre-intervention-25db5c1` e no ZIP de restauração. O deploy anterior pode ser promovido pelo painel da Vercel ou reconstruído a partir dessa referência. O aceite desta revisão permanece pendente.

## Diagnóstico da implementação anterior

| Núcleo | Capacidade observada no código anterior | Falha ou limite |
|---|---|---|
| CORE | Invocava funções determinísticas e registrava uma atribuição aprovada | A página de riscos ainda renderizava alertas auxiliares separados |
| ATLAS | Avaliava implantação e renovação e produzia índice de saúde | Pouco contexto de compromissos e resultados do cliente |
| CHRONOS | Avaliava vencimento, cadeia de dependências e concentração de prazos | Sem duração, calendário de expediente ou cálculo de caminho crítico com duração |
| SENTINEL | Somava fatores ponderados e aplicava teto de 100 | A interface exibia fatores brutos ao lado do teto sem explicar a escala |
| NEXUS | Ordenava candidatos por carga e concentração de prazo | Cada candidato era avaliado como se as outras propostas não existissem |
| ORACLE | Apresentava proposta e justificativa | Atribuição individual, sem reservas compartilhadas nem alternativas de capacidade |
| AEGIS | Validava dependências e guardava alterações no histórico local | Sem decisão explícita de rejeição e sem validação em lote |

Os blocos e as setas da versão anterior eram uma representação visual dessa sequência síncrona em JavaScript. As funções existiam e executavam cálculos. Não havia serviços autônomos, agenda de processamento, agentes generativos, telemetria remota ou execução em segundo plano.

## Mudanças e consequências

- **Incidentes.** CORE publica um caso por chave de tarefa ou cliente. Atraso, falta de responsável e bloqueio são evidências no mesmo caso. Um caso crítico ponderado também aparece se as regras auxiliares não produzirem alertas. Painel, central e resumo consomem a mesma fila.
- **Capacidade e concorrência.** NEXUS percorre a fila em ordem de risco bruto e prazo. Cada proposta reserva uma vaga no lote calculado, inclusive no prazo correspondente. A pontuação de preferência é `3 × (abertas + reservadas) + 5 × (entregas no mesmo prazo) − min(3, entregas históricas do mesmo tipo)`. Menor valor vence, seguido de menor carga e ordem estável da equipe. A disponibilidade é capacidade operacional inferida. Não há jornada, férias ou certificações cadastradas.
- **Pontuação.** SENTINEL informa os fatores, a soma bruta e o índice normalizado. O máximo da soma é **140**: atraso 35, prioridade 15, bloqueio 20, titularidade ou sobrecarga 20, risco do cliente 20, conflito ou inconsistência 30. O índice é `arredondar(min(140, max(0, bruto)) × 100 / 140)`. O exemplo inicial passa de **119 brutos para 85/100**, em vez de ser truncado para 100. A projeção usa a mesma regra em uma cópia com as atribuições preparadas. Após gravação, o índice observado é recalculado e registrado.
- **Planos.** ORACLE liga o caso aos dados do cliente, ao candidato, às alternativas com carga prevista e aos pré-requisitos na ordem da cadeia. CHRONOS mostra a data mais tardia entre bloqueios e o atraso mínimo em relação ao prazo. O prazo sugerido não é uma promessa de término, pois as tarefas não têm duração estimada. Aprovar atribui responsáveis. Agendamento e resolução dos bloqueios continuam sujeitos à confirmação humana.
- **Decisão.** CORE reavalia cada assinatura antes de aprovar e AEGIS verifica duplicatas, disponibilidade, dependências, estado da tarefa e capacidade final. O lote altera os dados em uma gravação local. Rejeitar exige motivo, não altera tarefa e libera a reserva enquanto o mesmo caso se mantém. A auditoria de decisões permanece após recarregar. Propostas preparadas só existem na sessão da central. Uma vez aprovado um lote, as assinaturas concorrentes são reavaliadas antes de poderem gravar.
- **Central.** As execuções exibidas são avaliações reais efetuadas ao abrir o produto, alterar dados/data ou acionar a avaliação. A central mostra estado, horário, entradas, saídas, evidências, vínculos de tarefa e limites. Mantém até 12 execuções na sessão. O histórico de decisões, em contraste, é persistente.
- **Interface e idioma.** A fila mostra seis propostas por vez, os alertas ficam em linhas compactas, e o tutorial abre somente por opção em Dados e configurações. O seletor guarda a língua deste navegador e cobre navegação, controles e o fluxo principal. Texto criado pelo operador, parte dos registros legados e alguns detalhes gerados ainda podem exibir a língua em que foram registrados ou o texto canônico em português. A revisão editorial integral em inglês continua aberta.

## Verificação reproduzível

`npm test`, `npm run typecheck`, `npm run build` e `npm run test:e2e` foram executados. Para Playwright, sirva o build na porta definida em `playwright.config.ts`.

Os testes cobrem consolidação, reserva acumulada, normalização, ciclos, conclusão e reabertura inválidas, concorrência e propostas obsoletas, rejeição, troca de idioma e auditoria persistente. Também há verificação do build em Chromium com perfil Pixel 7.

Os registros são locais por origem. A aprovação valida novamente a cópia lida antes de gravar. Duas gravações rigorosamente simultâneas em abas diferentes não têm a garantia transacional de um backend. O histórico não é imutável nem representa auditoria de conformidade.
