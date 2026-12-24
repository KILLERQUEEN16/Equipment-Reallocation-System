# Lazarus UL-001 · Awakening 0.2.2

Lazarus is a functional, AI-assisted prototype for operational coordination. It evolves the principles of Project Nexus, an intelligent inventory system previously deployed across 17 computers, as reported by its creator. Centralized information, automation and operational monitoring inform Lazarus's seven specialized cores. Direct source-code reuse has not been verified. The demonstration includes 320 fictional clients and 15 fictional team members.

## How a decision is made

| Core | Responsibility in a coordinated case |
| --- | --- |
| CORE | Runs the analysis, combines findings by incident, coordinates preview and approval, and reevaluates the resulting state. |
| ATLAS | Adds the client's lifecycle, health, open commitments and history. |
| NEXUS | Finds viable owners and checks assignment capacity, including reservations across the proposed batch. |
| SENTINEL | Scores incident evidence and distinguishes observed risk from forecast risk. |
| ORACLE | Combines the evidence into a recommended intervention, effects and alternatives. |
| AEGIS | Validates the proposed changes and records the human decision with its evidence. |
| CHRONOS | Evaluates the deadline, prerequisite order and scheduling conflicts. |

SENTINEL normalizes raw points against a 140-point ceiling. A 119-point observed incident therefore displays 85/100. A forecast changes only the records included in the reviewed proposal, then runs the same evaluation used after approval. CORE checks the proposal against current state and rechecks batch capacity. The operator can reject the recommendation or adjust the set of actions before approving it. The suggested recovery date follows unfinished prerequisites and must be selected explicitly. Approving the date and owner does not clear the dependency.

For the verified Skybound Trampoline Park case, assigning Casey Patel and accepting the suggested date lowered observed risk from 119 to 71 raw points, or 85 to 51 normalized points. The task remained blocked. The audit entry preserves the before and after owner, date, status and risk, plus the decision, timestamp, dependency and scored evidence. The date and risk are time-dependent. See the archived verification for the observed run.

## Changes and compatibility

- New audit entries store structured values and translate labels at display and CSV export time. Legacy entries and user-authored notes remain in their original language.
- English is the first-run default. Existing language preferences are honored and the selection survives reload. Some existing operational narratives and imported text may still appear in their original language.
- Mobile client and task tables render as labeled lists. The updated navigation, core panel and audit use compact layouts. Notifications appear inside the workspace or dialog.
- The 0.2.1 rollback branch points to commit `65e66a0`. Activating an older deployment does not reverse changes in a user's browser data. Export a backup before switching versions.

## Validation and limits

TypeScript, the production build, 25 Vitest tests and 9 Playwright tests passed. Playwright covered the desktop workflows and mobile emulation, including the default language, language persistence, an approved recovery, its stored audit entry and audit export. See [TEST_RESULTS.md](TEST_RESULTS.md) and [ARCHITECTURE-AWAKENING.md](ARCHITECTURE-AWAKENING.md).

The demo is deterministic and runs in the browser. Data and audit history are local to the origin and browser, with JSON backup and restore. There is no shared user database, server-side audit trail or background monitoring. Core execution reflects real evaluations while the app is open. The final recording requires explicit product and voice approval.
