# Lazarus UL-001 · Awakening 0.2.0

Aplicação estática em React, TypeScript e Vite. A interface é em português brasileiro. Os nomes dos sete núcleos e os códigos internos dos estados mantêm a compatibilidade com a versão Genesis. A versão anterior está preservada na referência Git `fallback/genesis-0.1.0`.

## Responsabilidades

| Núcleo | Entrada | Saída |
|---|---|---|
| CORE | Dados da operação, data de referência e decisões explícitas | Relatórios coordenados e alterações aprovadas |
| CHRONOS | Tarefas abertas e dependências | Dias restantes, pré-requisitos incompletos e colisões de prazo |
| ATLAS | Clientes e tarefas avaliadas pelo CHRONOS | Indicadores de implantação, renovação e saúde do cliente |
| SENTINEL | Prazos, contexto do cliente e carga de trabalho | Classificação, pontuação e fatores de risco |
| NEXUS | Avaliações de risco e tarefas da equipe | Lista priorizada e candidatos com disponibilidade |
| ORACLE | Candidatos e contexto operacional | Recomendações com evidências e resumo executivo |
| AEGIS | Dados da operação e dependências | Verificação de integridade e evidência de aprovação no histórico |

Os cálculos são determinísticos. A pontuação do SENTINEL combina atraso, prioridade, bloqueios, carga do responsável, saúde do cliente e conflitos de prazo e tem teto de 100. É uma escala interna de priorização, sem interpretação como probabilidade. O NEXUS considera capacidade e concorrência de prazos. A ORACLE reaproveita essas saídas para explicar uma intervenção. A projeção avalia uma cópia dos dados com o novo responsável. O CORE recalcula e compara a assinatura das evidências antes de aplicar uma recomendação.

## Dados, persistência e transições

- `model.ts` define o formato de dados, o calendário de São Paulo, os indicadores e os registros de auditoria.
- `dependencies.ts` fornece a mesma travessia de dependências para prazos, riscos e edição. A conclusão exige responsável e todos os pré-requisitos concluídos. A reabertura que deixaria uma tarefa concluída com pré-requisito aberto é rejeitada.
- `workspace.ts` concentra leitura, validação e gravação. Antes de gravar, compara o estado lido com a cópia atual do navegador. Uma falha de persistência mantém o formulário aberto. O JSON inválido fica intacto para recuperação. A substituição por restauração ou redefinição é explícita.
- `locale.ts` apresenta datas, números e estados em pt-BR. Os textos gerados conhecidos da demonstração Genesis são adaptados em memória. Notas e outros conteúdos digitados pelo usuário são preservados. O histórico anterior mantém o texto original, com tradução dos rótulos reconhecidos na exibição.
- `Navigation.tsx`, `main.tsx` e `intelligence/Panel.tsx` apresentam dados e enviam ações ao domínio. A navegação é responsiva e mantém os nomes canônicos dos núcleos.

## Limitações

O armazenamento e o histórico são locais ao navegador e à origem. O controle de versão da gravação detecta alterações já visíveis entre abas, sem oferecer uma transação distribuída. A troca de endereço do site cria outro armazenamento e os dados podem ser transferidos por JSON. A execução dos núcleos depende da página aberta. Os registros demonstrativos são fictícios, e o histórico local não é um registro imutável para fins de conformidade.

A origem do produto é o Projeto Nexus. A implantação informada de 17 computadores pertence ao Nexus. A relação com o Lazarus é conceitual e arquitetural.

## Coerência entre painel, lista e resumo

`overview.ts` reúne a seleção temporal das tarefas, a fila ordenada de alertas e o texto executivo. Todos usam a mesma data operacional do relatório CORE. O painel resume uma prioridade por registro, enquanto a central de riscos mantém os alertas individuais. Os indicadores abrem listas com os filtros correspondentes. Em modo de observação, o resumo exibe os dados e as evidências sem sugerir ações.

O ATLAS considera a tarefa de renovação concluída quando o seu prazo pertence à janela de 30 dias que termina na data de renovação. Uma tarefa bloqueada não conta como cobertura. Esse indicador acompanha o trabalho operacional, e o vencimento cadastrado continua sendo a referência da renovação. O sistema não infere a assinatura de um contrato a partir da conclusão de uma tarefa.
