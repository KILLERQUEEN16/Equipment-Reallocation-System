import {capacity, date, taskAudit, type Data} from '../model';
import {aegis, atlas, chronos, dependencyPaths, nexus, sentinel, validateBackup, type Finding} from './engines';

export type Level = 0 | 1 | 2;
export interface CoreEvent { engine: string; topic: string; findings: Finding[]; status: 'Evaluated' | 'Review needed' | 'Unavailable' }
export interface Intervention {
  taskId: string;
  title: string;
  client: string;
  from: string;
  owner: string;
  score: number;
  remaining: number;
  evidence: string;
  rationale: string;
  signature: string;
}

export function evaluate(data: Data, today = date()) {
  const events: CoreEvent[] = [];
  function dispatch(engine: string, topic: string, findings: Finding[], status: CoreEvent['status'] = 'Evaluated') {
    events.push({engine, topic, findings, status});
  }
  const paths = dependencyPaths(data.tasks);
  const deadlines = chronos(data, today, paths);
  dispatch('CHRONOS-06', 'Deadline and dependency assessment', deadlines.filter(d => d.remaining <= 7 || d.conflict || d.sameDay >= 3).map(d => ({
    subject: d.task.title, severity: d.remaining < 0 || d.conflict ? 'High' : 'Watch',
    evidence: `${d.remaining < 0 ? `${-d.remaining} days overdue` : `${d.remaining} days remaining`} · due ${d.task.due}${d.path.length ? ` · prerequisite chain: ${[...d.path].reverse().map(t => `${t.title} [${t.due}, ${t.status}]`).join(' → ')}` : ''}${d.sameDay >= 3 ? ` · ${d.sameDay} owner deadlines that day` : ''}`,
    action: d.conflict ? 'Bring forward the prerequisite or agree a new handoff date.' : d.sameDay >= 3 ? 'Review the same-day workload with the owner.' : 'Confirm an owner and check readiness before the due date.',
  })));
  const clients = atlas(data.clients, deadlines, today);
  dispatch('ATLAS-01', 'Client health assessment', [...clients.values()].filter(c => c.health < 100).sort((a,b) => a.health-b.health).map(c => ({
    subject: c.client.name, severity: c.health <= 60 ? 'High' : 'Watch',
    evidence: `${c.health}/100 health · ${c.delayed} overdue onboarding commitments · renewal ${c.renewal < 0 ? `${-c.renewal} days past` : `in ${c.renewal} days`} · ${c.renewalRisk} renewal risk points · ${c.client.risk} recorded risk`,
    action: c.delayed ? 'Review overdue onboarding work with the client owner.' : c.renewalRisk ? 'Confirm renewal coverage with the client owner.' : 'Review the recorded client risk with the owner.',
  })));
  const risks = sentinel(deadlines, clients);
  dispatch('SENTINEL-03', 'Weighted risks and scheduling anomalies', [...risks].filter(r => r.score >= 25).sort((a,b) => b.score-a.score).map(r => ({
    subject: r.task.title, severity: r.severity, evidence: `${r.score}/100 · ${r.evidence}`,
    action: r.problem ? 'Correct the dependency graph before proceeding.' : r.blockers.length ? 'Resolve the earliest unfinished prerequisite before closing the handoff.' : 'Confirm accountability and agree a recovery plan.',
  })));
  const ranked = nexus(data, risks);
  dispatch('NEXUS-02', 'Workload and priority assessment', ranked.filter(r => r.needsOwner || r.blockers.length).map(r => ({
    subject: r.task.title, severity: r.severity,
    evidence: r.candidate ? `${r.candidate.owner} has ${r.candidate.open}/${capacity} open commitments and ${r.candidate.sameDay} due on this date · task risk ${r.score}/100` : `${r.ownerLoad} owner commitments · ${r.blockers.length} unfinished prerequisites · task risk ${r.score}/100`,
    action: r.candidate ? `Review assignment to ${r.candidate.owner}.` : r.needsOwner ? 'Review team capacity manually before reassigning.' : 'Review the unfinished prerequisites in dependency order.',
  })));
  const integrity = aegis(data, paths);
  const backupValid = validateBackup(data);
  dispatch('AEGIS-05', 'Integrity and intervention audit', [
    ...integrity, {subject: 'Workspace backup', severity: backupValid ? 'Info' : 'High', evidence: `${backupValid ? 'Backup checks passed' : 'Backup checks failed'} · ${data.activity.length} audit entries`, action: backupValid ? 'Export a backup before bulk changes.' : 'Resolve invalid dates or references before restoring this snapshot.'},
    ...data.activity.filter(line => line.includes('AEGIS-05 | Operator approved')).slice(0,1).map(line => ({subject: 'Latest approved intervention', severity: 'Info' as const, evidence: line, action: 'Review the outcome in Activity history.'})),
  ], integrity.length || !backupValid ? 'Review needed' : 'Evaluated');

  const proposals: Intervention[] = ranked.flatMap(r => {
    if (!r.candidate || !r.client || r.problem || !Number.isFinite(r.remaining) || r.remaining > 7) return [];
    const evidence = `${r.client.client.name} · health ${r.client.health}/100 · ${r.remaining < 0 ? `${-r.remaining} days overdue` : `${r.remaining} days remaining`} · ${r.evidence}`;
    const rationale = `Assign ${r.candidate.owner}, who has ${r.candidate.open}/${capacity} open commitments and ${r.candidate.sameDay} due on this date. ${r.blockers.length ? `Resolve ${[...r.blockers].reverse().map(t => t.title).join(' → ')} before closing the task.` : 'Confirm readiness with the client owner.'}`;
    return [{taskId:r.task.id, title:r.task.title, client:r.client.client.name, from:r.task.owner, owner:r.candidate.owner, score:r.score, remaining:r.remaining, evidence, rationale,
      signature:JSON.stringify([r.task, r.client, r.path, r.candidate, r.score, r.remaining])}];
  });
  dispatch('ORACLE-04', 'Cross-core intervention and briefing', proposals.map(p => ({subject:p.title,severity:p.score >= 75 ? 'Critical' : p.score >= 50 ? 'High' : 'Watch',evidence:p.evidence,action:p.rationale})));
  dispatch('CORE-00', 'Evaluation and coordination', [{
    subject: `${events.length} engine reports received`, severity: 'Info',
    evidence: `${ranked.length} open commitments assessed · ${proposals.length} assignment interventions available`,
    action: proposals.length ? 'Review the evidence and require operator approval before applying a prepared assignment.' : 'Continue monitoring the workspace.',
  }]);
  return {events, proposals, ranked, today};
}

export function approveIntervention(data: Data, proposal: Intervention, level: Level, today = date()): Data {
  if (level !== 2) throw new Error('Level 2 is required to approve a prepared intervention.');
  const current = evaluate(data, today).proposals.find(item => item.taskId === proposal.taskId);
  if (!current || current.signature !== proposal.signature) throw new Error('The evidence changed. Prepare a fresh intervention.');
  const before = data.tasks.find(task => task.id === current.taskId)!;
  const after = {...before, owner: current.owner};
  return {
    ...data,
    tasks: data.tasks.map(task => task.id === after.id ? after : task),
    activity: [`AEGIS-05 | Operator approved | ${taskAudit(before,after,data.clients)} | Evidence: ${current.evidence} | Recommendation: ${current.rationale}`, ...data.activity],
  };
}

export function intelligenceBriefing(report: ReturnType<typeof evaluate>, level: Level) {
  const urgency = report.ranked.slice(0,3).map(r => `${r.task.title} · ${r.severity} ${r.score}/100 · ${r.evidence}`);
  const actions = level > 0 ? report.proposals.slice(0,3).map(p => `${p.title} — ${p.rationale}`) : [];
  return [...urgency,...actions].join('\n') || 'No open commitments in the assessed workspace.';
}
