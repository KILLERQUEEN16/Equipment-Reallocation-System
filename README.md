# Lazarus Operations · UL-001

A [intervenção de engenharia do Awakening 0.2.1](INTERVENCAO-ENGENHARIA.md) documenta a auditoria dos sete núcleos, a escala de risco e o fluxo de incidentes e aprovações. Para voltar ao código do deploy anterior, use `fallback/pre-intervention-25db5c1`.


**Awakening 0.2.1** é a versão atual, com interface em português brasileiro. Veja a [arquitetura, os limites e o funcionamento dos sete núcleos](ARCHITECTURE-AWAKENING.md), os [resultados dos testes](TEST_RESULTS.md) e o [procedimento de publicação](WEB-DEPLOYMENT.md). A referência `fallback/genesis-0.1.0` preserva a versão anterior.



**Genesis 0.1.0** — Functional operations coordination prototype built with AI-assisted development. Every record is fictional demonstration data. No business outcomes or customer claims are implied.


## Project Nexus and Lazarus UL-001

Augusto Gabriel Nascimento de Oliveira developed Project Nexus, an intelligent inventory system that centralized information and automated processes. Nexus was deployed across 17 computers.

Lazarus is a conceptual and architectural evolution of that work. It applies the same principles of organization, monitoring, and automation to operational coordination, expanding the design into seven specialized intelligence cores. The original Nexus source code was unavailable for verification. The 17-computer deployment refers to Project Nexus. Lazarus is an AI-assisted functional prototype demonstrated with fictional data.

Open **About** in Lazarus for the product lineage. The presentation opening, Brazilian Portuguese narration, and English subtitles are included in the [presentation review materials](delivery/command-center/REVIEW.md).

## Run locally

Requires Node.js 22+ and npm.

```sh
npm ci
npm run dev
```

The development server listens on port 3000. All functionality runs without credentials, a backend, or paid services.

```sh
npm test             # critical domain tests
npm run typecheck    # strict TypeScript
npm run build        # dist/ static production output
```

Browser verification: `npx playwright install chromium`, then run the app in another terminal and execute `npx playwright test`. The included configuration uses `/usr/bin/chromium` when installed; change `executablePath` to your Chromium installation or remove `launchOptions.executablePath` to use Playwright's managed browser.

## Product modules

- **Core**: calculated active clients, open/overdue tasks, deadlines, onboarding progress, client risk flags, team workload, and activity.
- **Atlas**: create/edit clients, owner, lifecycle, renewal, milestone, risk, and notes. Search by company/owner; filter by stage.
- **Nexus**: create/edit tasks, owner/client, deadline, priority, status, dependency, and internal/external classification. Search, status filter, list and Kanban views. Kanban cards open the editor; status changes are made in the editor.
- **Sentinel**: deterministic alerts for overdue work, deadlines within three days, unresolved dependencies, delayed onboarding, renewals within 30 days, more than eight open commitments per owner, and unassigned work. Every alert links to its record and recommends an action.
- **Oracle**: data-derived daily briefing with clipboard copy and selectable text fallback.
- **Data & settings**: CSV exports, validated JSON backup/restore, and repeatable demo reset.

## Guided demo

Choose **Start guided demo** on Overview. Skybound Trampoline Park begins at 0% onboarding progress.

1. Open the overdue “Complete onboarding handoff” task.
2. Inspect its risk in Sentinel.
3. Assign an owner and save.
4. Open the “Approve brand assets” dependency; set Completed and save.
5. Return to the handoff; set Completed and save.
6. Progress becomes 50%; open and overdue task totals each decrease by two. Reload to verify persistence.

Use Data & settings → Reset Demo Data → Confirm reset to repeat. Reset generates dates relative to today.

## Architecture and data semantics

React + TypeScript + Vite, Tailwind CSS, Lucide icons, Vitest, and Playwright. `src/model.ts` owns types, seed data, validation, CSV escaping, metrics, risk rules, and briefing generation. `src/main.tsx` provides client-side navigation, forms, data persistence, and module views. `src/style.css` provides responsive presentation.

A single state snapshot is saved under `lazarus-ul001-v1` in LocalStorage after every edit. No data leaves the browser. Invalid stored data falls back to demo data. Storage failures show a warning. JSON restore replaces the workspace after shape/reference checks; export first to preserve prior work.

Onboarding progress = completed Onboarding commitments / all Onboarding commitments. Legacy tasks without a work type are treated as Onboarding. It updates for any client when tasks change; lifecycle stage stays an explicit user choice. Active client count includes only the Active stage. High risk flags are user-maintained; rule-based risks are computed independently. Deadlines use ISO calendar dates; a task is overdue when its date precedes today. Completed tasks produce no task risk alerts. Completion requires an owner and a completed direct dependency; overdue completion additionally requires a resolution note; editing prevents dependency cycles. Team members are the 15 fixed demo owners.

## Airtable-compatible mapping (file import only)

Export CSV, create the following Airtable fields, and import the CSV. No live Airtable integration is implemented.

| Export | Column | Airtable field type |
|---|---|---|
| Clients | id | Single line text; retain as external key |
| Clients | name | Primary single line text |
| Clients | owner | Single select or text |
| Clients | stage | Single select: New, Onboarding, Active, Renewal, At Risk |
| Clients | milestone | Single line text |
| Clients | renewal | Date (ISO YYYY-MM-DD) |
| Clients | risk | Single select: Low, Medium, High |
| Clients | notes | Long text |
| Tasks | id | Single line text; retain as external key |
| Tasks | title | Primary single line text |
| Tasks | owner | Single select or text; blank means unassigned |
| Tasks | client | Text containing client external id |
| Tasks | due | Date |
| Tasks | priority | Single select: Low, Medium, High |
| Tasks | status | Single select: Pending, In Progress, Blocked, Completed |
| Tasks | dependency | Text containing task external id |
| Tasks | classification | Single select: Internal, External |
| Tasks | kind | Single select: Onboarding, Renewal, Campaign, Deliverable, Follow-up |
| Tasks | resolution | Long text |

Resolve client/dependency external IDs to linked records manually if desired. Progress is derived and not exported as a stored field. CSV quotes commas/newlines/quotes and prefixes formula-like cell values with an apostrophe for spreadsheet safety. JSON is the lossless backup format.

## Vercel delivery

1. Push this repository to your GitHub account.
2. In Vercel choose **Add New → Project**, import the repository, and choose **Vite**.
3. Use `npm ci`, build command `npm run build`, output directory `dist`. No environment variables required.
4. Deploy and use the URL Vercel returns. Each visitor gets independent browser-local demo records.

`vercel.json` includes the build/output configuration. Navigation is state-based, so no route rewrites are necessary. A refresh opens Overview while retaining records. No production deployment has been performed by this task.

## Validation and limitations

See TEST_RESULTS.md for executed checks. This is a single-browser prototype: no login, multi-user collaboration, server backup, notifications, attachments, or live integrations. Clearing browser data removes records; use JSON backup. Task deletion and owner administration are outside this version. Activity history records timestamped owner/status/deadline/dependency changes, accountable owner, and completion resolution notes. It is a local operational log, not an authenticated audit trail. Calendar boundaries use the browser's ISO date representation. The supplied 320-client portfolio is verified in browser tests. Multi-tab concurrent editing is not supported; larger imports have not been benchmarked. This prototype demonstrates workflows, not a production security boundary.

Narrated video generation requires an audio tool unavailable in this session. DEMO_SCRIPT.md, DEMO_STORYBOARD.md, and SUBTITLES.srt provide the ready-to-record alternative.

## Cloud preview

The app is running on port 3000 in the current workspace, but this environment has no HTTP preview configured. To view it through Cloud, open **Edit Environment → HTTP Previews**, add **3000**, and choose **Apply to this chat**. Restart with `npm run dev` after a stopped runtime. The environment's returned preview URL should be used; localhost is not a shareable URL. Use Vercel for recruitment reviewers or access beyond this Cloud session.

## Operations coordinator workflow — venue portfolio

The refreshed demo contains **320 unique fictional entertainment venues**, **15 teammates**, and **120 operational commitments**. Venue types include trampoline parks, bowling centers, roller rinks, and family entertainment centers. This is fictional operational tracking, not 320 real customers or evidence of live concurrent usage. Existing LocalStorage records are preserved: export a backup and reset the demo to load the refreshed portfolio.

In Nexus, filter commitments by owner, status, and work type (Onboarding, Renewal, Campaign, Deliverable, Follow-up). Lists and client cards initially show 24 records; use Show more or search the complete portfolio. Kanban uses the same paginated set. Export actions include the complete dataset, independent of view pagination.

Start the guided Skybound Trampoline Park handoff. Assign an owner after checking their open commitments against the eight-commitment planning threshold. Resolve the brand asset approval and write a resolution note. Complete the handoff with a note explaining verification and the next step. Verify 50% onboarding completion, two fewer open/overdue commitments, and the timestamped trail in **Activity history**. Search that history by venue, owner, task, or outcome; export it to CSV. The threshold is an advisory count, not estimated work hours or a hard scheduling limit. Team workload remains visible for all 15 people.

Additional Airtable fields for the Tasks CSV:

| Column | Airtable field type |
|---|---|
| kind | Single select: Onboarding, Renewal, Campaign, Deliverable, Follow-up |
| resolution | Long text: outcome and recovery notes |

Activity CSV contains an `event` long-text column with timestamp, venue/task reference, changed fields and accountable owner. JSON retains the full history. No paid dependencies or extra infrastructure were added.

## Final delivery (feature freeze)

See [delivery/DELIVERY.md](delivery/DELIVERY.md) for the 113-second 1080p silent captioned application recording, matching English narration script/SRT, exact recording sequence, fresh demo backup, resolution evidence, standalone HTML, and preview-access blocker. App source checksums were verified unchanged. No AI narration was generated.

Latest presentation exports: [delivery/polish/DELIVERY.md](delivery/polish/DELIVERY.md). This supersedes the earlier 113-second presentation with a 119-second candidate-specific video and refreshed visual styling; workflow logic and data structures are preserved.

## Distributed Operational Intelligence

Open **Core Intelligence**. CORE-00 coordinates typed engine reports in the browser. CHRONOS-06 analyzes calendar days to deadlines, same-day owner workload and prerequisite chains. ATLAS-01 calculates client health from recorded risk, delayed onboarding and renewal coverage. SENTINEL-03 classifies the weighted task risks and surfaces dependency and scheduling anomalies. NEXUS-02 ranks commitments and recommends team members below the planning threshold, preferring fewer open tasks and same-day commitments. ORACLE-04 combines those signals into the recommendation and the executive briefing. AEGIS-05 checks integrity, validates restores and records approved interventions in the existing activity history.

Level 0 shows observations. Level 1 adds recommendations. Level 2 lets operators prepare an assignment and explicitly approve it. Preparing an intervention makes no record changes. Approval requires matching current task, client, dependency and workload evidence. It saves the owner update and audit entry together. Existing LocalStorage records and the JSON schema remain compatible. The cores run in the open browser and recalculate on workspace or calendar-date changes. Date conflict rules use due dates and assigned commitments rather than a calendar integration or estimated work durations.

The coordinated demo uses an approaching Lucky Lane Bowling Center assignment. See [the demo walkthrough](delivery/intelligence/DEMO.md).

## Awakening 0.2.2

[Release notes and engineering verification](AWAKENING-022.md)

[Touchpoints acceptance walkthrough](TOUCHPOINTS-REVIEW.md)
