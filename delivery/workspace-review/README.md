# Lazarus UL-001 · Revisão de identidade

O cabeçalho reúne a marca Lazarus, a data operacional, o idioma e a navegação por áreas. A visão geral agrupa prioridades e prazos em uma coluna de trabalho, com saúde dos clientes e capacidade da equipe numa coluna de contexto. No celular, a navegação se abre abaixo do cabeçalho e as duas colunas se empilham.

IBM Plex Sans e IBM Plex Mono continuam hospedadas com o aplicativo. A paleta usa grafite azulado, ardósia e aço, com azul Lazarus para seleção e ações. Os estados operacionais mantêm rótulos e cores próprios.

| Área | Desktop | Celular |
| --- | --- | --- |
| Visão geral | [Captura](desktop-overview.png) | [Captura](mobile-overview.png) |
| Carteira de clientes | [Captura](desktop-clients.png) | [Captura](mobile-clients.png) |
| Inteligência operacional | [Captura](desktop-intelligence.png) | [Captura](mobile-intelligence.png) |
| Navegação expandida | — | [Captura](mobile-navigation.png) |

**Validação.** Build e TypeScript aprovados. Passaram 26 testes unitários e 9 testes de navegador. Visão geral, clientes, tarefas, riscos e inteligência foram verificadas em inglês e português de 320 a 1440 px. As capturas foram feitas em Chromium, com Pixel 7 emulado para celular.

O commit `23486e9` foi preservado para retorno. A revisão mantém os cálculos, a persistência e os fluxos de aprovação da versão 0.2.2.
