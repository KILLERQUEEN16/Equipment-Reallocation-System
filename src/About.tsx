import { t as tr } from "./locale";
import { ArrowRight, Boxes, Network } from "lucide-react";

export function About() {
  return (
    <section
      className="panel product-origin"
      aria-label={tr("Origem do projeto")}
    >
      <div className="origin-lineage">
        <div>
          <Boxes size={23} />
          <div>
            <h2>{tr("Projeto Nexus")}</h2>
            <p>{tr("Gestão inteligente de inventário")}</p>
          </div>
        </div>
        <ArrowRight className="origin-arrow" size={21} aria-hidden="true" />
        <div>
          <Network size={23} />
          <div>
            <h2>Lazarus UL-001</h2>
            <p>{tr("Coordenação operacional")}</p>
          </div>
        </div>
      </div>
      <div className="origin-body">
        <h2>{tr("Do inventário à coordenação operacional")}</h2>
        <p>
          {tr(
            "Augusto Gabriel Nascimento de Oliveira desenvolveu o Projeto Nexus para centralizar informações de inventário e automatizar processos. O Nexus foi implantado em 17 computadores.",
          )}
        </p>
        <p>
          {tr(
            "O Lazarus aplica os princípios de organização, monitoramento e automação do Nexus à coordenação operacional. Sete núcleos especializados cooperam na avaliação de prazos, clientes, riscos, capacidade, recomendações, coordenação e auditoria.",
          )}
        </p>
        <p>
          {tr(
            "A relação é conceitual e arquitetural. O código-fonte original do Nexus não estava disponível para verificação.",
          )}
        </p>
        <h2>{tr("Sobre esta versão")}</h2>
        <p>
          {tr(
            "O Lazarus é um protótipo funcional desenvolvido com apoio de inteligência artificial. Os clientes, as tarefas e os resultados da demonstração são fictícios. A implantação em 17 computadores pertence ao Projeto Nexus.",
          )}
        </p>
      </div>
    </section>
  );
}
