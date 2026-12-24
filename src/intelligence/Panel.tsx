import {useEffect, useMemo, useRef, useState} from 'react';
import {Activity, ArrowDown, ArrowRight, ArrowUpRight, Check, Clock3, GitBranch, Radio, Scale, ShieldCheck, Users} from 'lucide-react';
import {approveIntervention, evaluate, type Intervention, type Level} from './core';
import type {Data} from '../model';
import './command-center.css';

const engines = {
  'CHRONOS-06': {label:'Deadline', icon:Clock3},
  'ATLAS-01': {label:'Client context', icon:Users},
  'SENTINEL-03': {label:'Risk assessment', icon:Activity},
  'NEXUS-02': {label:'Capacity', icon:Scale},
  'ORACLE-04': {label:'Intervention', icon:GitBranch},
  'AEGIS-05': {label:'Integrity & audit', icon:ShieldCheck},
  'CORE-00': {label:'Orchestration', icon:Radio},
};
type Engine = keyof typeof engines;
type Comparison = {proposal: Intervention; score: number; ownerLoad: number};

export function IntelligencePanel({data, report, level, setLevel, commit, openTask}: {
  data: Data; report: ReturnType<typeof evaluate>; level: Level; setLevel: (level: Level) => void;
  commit: (before: Data, after: Data) => boolean; openTask: (id: string) => void;
}) {
  const [prepared, setPrepared] = useState<Intervention|null>(null);
  const [approved, setApproved] = useState<Comparison|null>(null);
  const [message, setMessage] = useState('');
  const [deadlineFilter, setDeadlineFilter] = useState(false);
  const [engine, setEngine] = useState<Engine>('CORE-00');
  const [taskId, setTaskId] = useState('');
  const reviewRef = useRef<HTMLElement>(null);
  const riskRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (prepared) reviewRef.current?.scrollIntoView({block:'nearest'});
  }, [prepared]);
  useEffect(() => {
    if (approved) riskRef.current?.scrollIntoView({block:'nearest'});
  }, [approved]);
  const shown = report.proposals.filter(item => !deadlineFilter || item.remaining >= 0);
  const proposal = prepared ?? shown.find(item => item.taskId === taskId) ?? shown[0];
  const assessment = report.ranked.find(item => item.task.id === (approved?.proposal.taskId ?? proposal?.taskId)) ?? report.ranked[0];
  const event = report.events.find(item => item.engine === engine);
  const stale = !!prepared && !report.proposals.some(item => item.taskId === prepared.taskId && item.signature === prepared.signature);

  // Evaluate the candidate owner on an ephemeral copy using the same engine pipeline.
  const projected = useMemo(() => {
    if (level === 0 || !proposal || stale || approved) return null;
    const draft = {...data, tasks: data.tasks.map(task => task.id === proposal.taskId ? {...task,owner:proposal.owner} : task)};
    return evaluate(draft,report.today).ranked.find(item => item.task.id === proposal.taskId) ?? null;
  }, [data, report.today, level, proposal, stale, approved]);

  function prepare(item: Intervention) {
    setTaskId(item.taskId);
    setPrepared(item);
    setApproved(null);
    setMessage('');
  }

  function approve() {
    if (!prepared) return;
    try {
      const updated = approveIntervention(data,prepared,level);
      if (!commit(data, updated)) throw new Error('Workspace changed or storage is unavailable. Refresh and review the current evidence.');
      const next = evaluate(updated,report.today).ranked.find(item=>item.task.id===prepared.taskId)!;
      setApproved({proposal:prepared, score:next.score, ownerLoad:next.ownerLoad});
      setEngine('AEGIS-05');
      setMessage(`Approved and recorded by AEGIS-05. ${prepared.owner} now owns ${prepared.title}. Risk ${prepared.score} → ${next.score}/100.`);
      setPrepared(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Approval failed.');
    }
  }

  function node(id: Engine) {
    const entry = report.events.find(item=>item.engine===id);
    const {label,icon:Icon} = engines[id];
    return <button type="button" className="engine-card cc-node" aria-pressed={engine===id} onClick={()=>setEngine(id)}>
      <Icon size={17}/><span><b>{id}</b><small>{label}</small></span>
      <span className={`cc-node-count ${entry?.status==='Review needed'?'signal-high':''}`}>{entry?.findings.length ?? '—'}<span className="sr-only"> findings</span></span>
    </button>;
  }

  const focused = level > 0 ? approved?.proposal ?? proposal : undefined;
  const before = approved?.proposal.score ?? assessment?.score;
  const after = approved?.score ?? projected?.score;

  return <div className="command-center cc">
    <div className="cc-bar">
      <div><Radio size={17}/><strong>Core Intelligence</strong><span>{report.today}</span></div>
      <label>Autonomy level <select value={level} onChange={change=>{
        setLevel(Number(change.target.value) as Level);
        setPrepared(null);
        setApproved(null);
        setMessage('');
      }}>
        <option value={0}>Level 0 · Observe</option>
        <option value={1}>Level 1 · Recommend</option>
        <option value={2}>Level 2 · Prepare for approval</option>
      </select></label>
    </div>
    <div className="cc-grid">
      <section className="panel cc-flow" aria-label="Engine status">
        <div className="cc-heading"><div><h2>Decision flow</h2><p>Follow the evaluation from deadline to intervention and audit.</p></div><GitBranch size={20}/></div>
        <div className="cc-graph">
          <div className="cc-flow-row">{node('CHRONOS-06')}<ArrowRight className="cc-link" size={15}/>{node('ATLAS-01')}<ArrowRight className="cc-link" size={15}/>{node('SENTINEL-03')}</div>
          <div className="cc-join"><ArrowDown size={15}/><span>Ranked risk informs assignment</span><span aria-hidden="true">↲</span></div>
          <div className="cc-flow-row">{node('NEXUS-02')}<ArrowRight className="cc-link" size={15}/>{node('ORACLE-04')}<ArrowRight className="cc-link" size={15}/>{node('CORE-00')}</div>
          <div className="cc-audit-path"><span>Approved changes enter the audit history</span><ArrowRight size={16}/>{node('AEGIS-05')}</div>
        </div>
        {event&&<div className="cc-event">
          <div className="cc-event-title"><div><small>{event.engine} · {event.status}</small><h3>{event.topic}</h3></div><span>{event.findings.length} {event.findings.length===1?'finding':'findings'}</span></div>
          {event.findings.length ? <ol className="cc-findings">{event.findings.map((finding,index)=><li key={index}>
            <div><strong>{finding.subject}</strong><span className={`signal signal-${finding.severity.toLowerCase()}`}>{finding.severity}</span></div>
            <p>{finding.evidence}</p>{level>0&&<p className="cc-action">{finding.action}</p>}
          </li>)}</ol> : <p>No findings in this evaluation.</p>}
        </div>}
      </section>

      <section ref={riskRef} className="panel cc-risk" aria-label="Risk assessment">
        <div className="cc-heading"><div><h2>Risk assessment</h2><p>{approved?'Approved intervention':'Active operational problem'}</p></div><Activity size={21}/></div>
        {assessment ? <>
          <div className="cc-problem">
            <span className={`signal signal-${assessment.severity.toLowerCase()}`}>{assessment.severity}</span>
            <h3>{assessment.task.title}</h3><p>{assessment.client?.client.name ?? 'Client unavailable'}</p>
            <div className="cc-problem-meta"><span><Clock3 size={14}/>{assessment.remaining < 0 ? `${-assessment.remaining} days overdue` : `${assessment.remaining} days remaining`}</span><span><Users size={14}/>{assessment.task.owner || 'Unassigned'}</span></div>
          </div>
          <div className="cc-comparison">
            <div><small>{approved?'Before approval':'Current risk'}</small><strong className={before!==undefined&&before>=50?'cc-elevated':''}>{before}<span>/100</span></strong></div>
            {after!==undefined&&<><ArrowRight size={19}/><div><small>{approved?'After approval':'Projected if approved'}</small><strong>{after}<span>/100</span></strong></div></>}
          </div>
          <p className="cc-comparison-note">{approved?`${approved.ownerLoad} open commitments with the new owner at approval.`:after!==undefined?'Same risk engine, with the proposed owner applied to a read-only view.':'Weighted evidence from the current workspace.'}</p>
          <div className="cc-evidence"><h4>{approved?'Evidence at approval':'Risk factors'}</h4><ul>{(approved?.proposal.evidence ?? assessment.evidence).split(' · ').map((factor,index)=><li key={index}>{factor}</li>)}</ul></div>
          {focused&&<div className="cc-recommend"><small>ORACLE-04 · {approved?'Approved recommendation':'Recommended intervention'}</small>
            <h4>{focused.from||'Unassigned'} <ArrowRight size={15}/> {focused.owner}</h4><p>{focused.rationale}</p>
            {!approved&&!prepared&&level===2&&<button className="button primary" onClick={()=>prepare(focused)}>Review recommended assignment</button>}
          </div>}
          <button className="button cc-open" onClick={()=>openTask(assessment.task.id)}>Open source task <ArrowUpRight size={14}/></button>
        </> : <p className="cc-empty">No open commitments in the workspace.</p>}
      </section>
    </div>
    {message&&<p role="status" className="approval-message">{message}</p>}
    {prepared&&<section ref={reviewRef} className="panel cc-approval" aria-label="Prepared intervention">
      <div className="cc-heading"><div><h2>Review assignment</h2><p>{prepared.title} · {prepared.client}</p></div><ShieldCheck size={21}/></div>
      <div className="cc-approval-body"><strong>{prepared.from||'Unassigned'} → {prepared.owner}</strong><p>{prepared.evidence}</p><p>{prepared.rationale}</p>
      {stale&&<p className="signal-high">Evidence changed. Prepare the intervention again.</p>}
      <div className="toolbar"><button className="button primary" disabled={stale} onClick={approve}><Check size={16}/> Approve assignment</button><button className="button" onClick={()=>setPrepared(null)}>Cancel</button></div></div>
    </section>}
    {level>0&&<section className="panel intervention-panel">
      <div className="panel-heading"><h2><ShieldCheck size={19}/> Intervention queue <span className="badge">{shown.length}</span></h2><label><input type="checkbox" checked={deadlineFilter} onChange={event=>{setDeadlineFilter(event.target.checked);setTaskId('');setApproved(null)}}/> Approaching deadlines only</label></div>
      {shown.length ? shown.map(item=><article className="intervention" key={item.taskId}>
        <div><h3><button className="cc-task-focus" onClick={()=>{setTaskId(item.taskId);setApproved(null);setPrepared(null);setEngine('ORACLE-04');riskRef.current?.scrollIntoView({block:'nearest'})}}>{item.title}</button></h3><p>{item.evidence}</p><p><b>ORACLE-04</b> · {item.rationale}</p></div>
        <div className="intervention-actions"><span className={`signal ${item.score>=75?'signal-critical':item.score>=50?'signal-high':''}`}>Risk {item.score}/100</span>
          <button className="button" onClick={()=>openTask(item.taskId)}>Open task <ArrowUpRight size={14}/></button>
          {level===2&&<button className="button primary" onClick={()=>prepare(item)}>Prepare assignment</button>}
        </div>
      </article>) : <p className="cc-empty">No eligible assignments for this view.</p>}
    </section>}
  </div>;
}
