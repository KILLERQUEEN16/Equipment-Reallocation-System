import {ArrowRight, Boxes, Network} from 'lucide-react';

export function About() {
  return <section className="panel product-origin" aria-label="Project lineage">
    <div className="origin-lineage">
      <div><Boxes size={23}/><div><h2>Project Nexus</h2><p>Intelligent inventory management</p></div></div>
      <ArrowRight className="origin-arrow" size={21} aria-hidden="true"/>
      <div><Network size={23}/><div><h2>Lazarus UL-001</h2><p>Operational coordination</p></div></div>
    </div>
    <div className="origin-body">
      <h2>From inventory to operational coordination</h2>
      <p>Augusto Gabriel Nascimento de Oliveira developed Project Nexus to centralize inventory information and automate processes. Nexus was deployed across 17 computers.</p>
      <p>Lazarus builds on Nexus’s architectural principles of organization, monitoring, and automation. It adapts those principles to operational coordination through seven specialized cores that work together on deadlines, client context, risk, workload, recommendations, orchestration, and audit.</p>
      <p>The connection is conceptual and architectural. The original Nexus source code was unavailable for verification.</p>
      <h2>The Lazarus prototype</h2>
      <p>Lazarus is a functional prototype developed with AI assistance. Its demonstration uses fictional clients, tasks, and outcomes. The 17-computer deployment belongs to the earlier Project Nexus.</p>
    </div>
  </section>;
}
