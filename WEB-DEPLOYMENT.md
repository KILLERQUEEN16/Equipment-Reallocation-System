# Lazarus UL-001 · Publicação web

A versão atual é Awakening 0.2.0. O Vite gera um site estático. A aplicação funciona em HTTPS sem backend, banco de dados, chaves de API ou variáveis de ambiente.

## Vercel pelo navegador

1. Entre no [painel da Vercel](https://vercel.com/dashboard) com sua conta e selecione **Add New → Project**.
2. Selecione **Import** no repositório `KILLERQUEEN16/Equipment-Reallocation-System`. Se ele não aparecer, conceda ao aplicativo da Vercel acesso a esse repositório pelo GitHub.
3. Se o seletor de branch estiver disponível, selecione `lazarus-web`. Se a importação usar a branch padrão, abra **Settings → Environments → Production → Branch Tracking** e ajuste a branch de produção para `lazarus-web`. Em **Deployments → Create Deployment**, use `lazarus-web` como referência e selecione **Production** se aparecer a escolha de ambiente.
4. Use **Vite**, diretório raiz **./**, instalação **npm ci**, build **npm run build** e saída **dist**. `vercel.json` já define o framework, o build e a saída.
5. Abra o endereço **HTTPS** que a Vercel atribuir após o deploy. Para aprovar intervenções no Chrome do Android, teste o domínio de produção com o JavaScript e o armazenamento do site habilitados.

Se preferir publicar diretamente sem importar o GitHub, extraia o ZIP de código-fonte em um computador com Node.js 22 ou superior. No diretório extraído, execute `npx --yes vercel login`, conclua a autorização na sua conta e execute `npx --yes vercel --prod`. A CLI retorna a URL de produção. Nenhuma credencial é necessária no código do Lazarus.

## Revisão no celular

1. Abra **Visão geral**, **Clientes**, **Tarefas** e **Sobre** pelo menu. A seção Sobre atribui a implantação em 17 computadores ao Projeto Nexus.
2. Em **Central de inteligência**, abra os relatórios dos sete núcleos. Selecione **Somente prazos próximos** e localize a tarefa da Lucky Lane Bowling Center com quatro dias restantes.
3. Selecione **Nível 2 · Preparar para aprovação**, prepare a atribuição e confirme em **Aprovar atribuição**. Confira a comparação de risco e o registro em **Histórico de atividades** após recarregar.
4. Use **Dados e configurações → Redefinir demonstração** para repetir o cenário. Essa ação substitui os registros locais. Use o backup JSON antes de redefinir se quiser conservar seus ajustes.

## Limitações

Os dados de demonstração são fictícios. Alterações e histórico ficam no armazenamento do navegador por origem. Navegadores e dispositivos têm cópias independentes, e limpar os dados do site remove a cópia local. Os núcleos calculam suas avaliações no navegador enquanto o aplicativo está aberto.
