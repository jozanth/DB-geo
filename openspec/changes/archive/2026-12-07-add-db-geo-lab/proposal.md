# Proposal

## Why

Aprender modelagem de banco de dados fica abstrato quando o estudante só lê teoria ou usa ferramentas profissionais complexas. Falta um laboratório que conecte, em tempo real, uma sintaxe simples de modelagem ao desenho conceitual e lógico do modelo, com erros visíveis no ponto exato da escrita. Este projeto cria esse laboratório e o entrega em contêineres Docker para que o ambiente rode de forma reproduzível.

## What Changes

- Criar a aplicação web db-geo com editor de texto e canvas geométrico lado a lado.
- Definir uma DSL em português para entidades, campos, tipos, `chave`, `unico`, `obrigatorio`, `referencia` e `relacao N:N`.
- Implementar parser tolerante que gera modelo parcial e diagnósticos com linha e coluna.
- Renderizar duas projeções do mesmo modelo: conceitual (entidades e relacionamentos) e lógica (tabelas, PK/FK e tabela de junção gerada para N:N).
- Exibir erros como destaque vermelho no editor, nas formas afetadas e em um painel clicável; trechos não interpretados aparecem como bloco vermelho no canvas.
- Aplicar layout automático, permitir arrastar nós e destacar forma e texto de forma cruzada.
- Persistir o modelo localmente e oferecer um exemplo inicial carregável.
- Empacotar a aplicação com Docker: imagem de produção multi-stage servida por nginx, compose para execução e ambiente de desenvolvimento com hot reload.
- Fora de escopo: execução de SQL, conexão com banco real, autenticação, colaboração, múltiplos projetos, importação de SQL e lições guiadas.

## Capabilities

### New Capabilities

- `schema-language`: gramática da DSL, tipos, modificadores, referências, validação semântica, diagnósticos e construção de modelo parcial.
- `schema-editor`: edição do texto com destaque de sintaxe, análise ao vivo e apresentação dos erros no editor e em painel.
- `schema-visualization`: projeções conceitual e lógica, formas geométricas, arestas, layout automático, destaque cruzado e estados de erro no canvas.
- `lab-workspace`: composição da tela, alternância de vistas, persistência local e exemplo carregável.
- `containerized-deployment`: construção e execução da aplicação via Docker e Docker Compose, com imagens separadas para produção e desenvolvimento.

### Modified Capabilities

Nenhuma. O projeto não possui specs existentes.

## Impact

- Novo frontend em React + TypeScript com Vite; sem backend.
- Dependências principais: CodeMirror 6, React Flow, ELK.js e Zustand.
- Novos artefatos de infraestrutura: Dockerfile multi-stage, estágio de desenvolvimento, docker-compose.yml, .dockerignore e configuração do nginx.
- Nenhuma API, banco de dados ou contrato externo existente é alterado.
