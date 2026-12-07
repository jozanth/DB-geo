# Tasks

## 1. Fundação do projeto

- [ ] 1.1 Criar o app Vite + React + TypeScript e verificar que `npm run dev` sobe a página inicial
- [ ] 1.2 Configurar os scripts `dev`, `build`, `preview`, `test`, `test:run` e `typecheck`, e verificar que `npm run typecheck` e `npm test` executam
- [ ] 1.3 Instalar CodeMirror 6, React Flow, ELK.js e Zustand, e verificar que o build de produção conclui
- [ ] 1.4 Criar o esqueleto de layout com editor, canvas e painel, e verificar que a tela renderiza lado a lado em desktop e empilhada em largura estreita
- [ ] 1.5 Configurar Vitest, Testing Library e jsdom, e verificar um teste smoke passando
- [ ] 1.6 Criar o README inicial com os comandos de desenvolvimento e verificar que os comandos documentados funcionam

## 2. Núcleo da DSL

- [ ] 2.1 Definir os tipos `Range`, `Entity`, `Field`, `Relation`, `Diagnostic` e `UnparsedBlock`, e verificar `npm run typecheck`
- [ ] 2.2 Implementar `lexemes.ts` com palavras reservadas, tipos, modificadores e identificadores Unicode, e cobrir com testes unitários
- [ ] 2.3 Implementar o tokenizer com offsets, linha/coluna, comentários e tokens inválidos, e testar entradas válidas e inválidas
- [ ] 2.4 Implementar o parser de entidades, campos, tipos e modificadores, e testar schemas multi-linha e de uma linha
- [ ] 2.5 Implementar o parser de `referencia`, `referencia unica` e `relacao N:N`, e testar as cardinalidades e os erros de alvo
- [ ] 2.6 Implementar a recuperação para bloco não fechado, tipo desconhecido, campo inválido e trechos não interpretados, com corpus de entradas incompletas
- [ ] 2.7 Implementar `analyze(text)` memoizado, retornando modelo parcial, diagnósticos e trechos não interpretados, e testar que entradas inválidas nunca lançam exceção
- [ ] 2.8 Documentar a gramática em `docs/gramatica.md` e verificar que os exemplos documentados são aceitos pelos testes

## 3. Validação semântica

- [ ] 3.1 Implementar diagnósticos de entidades duplicadas e campos duplicados, com ranges corretos, e cobrir com testes
- [ ] 3.2 Resolver referências, inferir o tipo da FK pela PK e tratar PK composta ambígua, com testes para cada caso
- [ ] 3.3 Implementar as regras de N:N duplicada e autorrelação N:N, e testar que nenhuma relação inválida é criada
- [ ] 3.4 Integrar o validador ao `analyze` e testar que referências não resolvidas ficam marcadas e o restante do modelo permanece
- [ ] 3.5 Documentar as regras semânticas em `docs/gramatica.md` e verificar que os cenários das specs têm testes correspondentes

## 4. Projeções e layout

- [ ] 4.1 Implementar `buildConceptual` com entidades, relações, cardinalidades, autoarestas e nós fantasmas, e cobrir com testes
- [ ] 4.2 Implementar `buildLogical` com tabelas, colunas, selos PK/FK/UQ/NN e tabelas fantasmas, e cobrir com testes
- [ ] 4.3 Implementar a geração de tabela de junção N:N, a normalização de nomes e a resolução de colisões, com testes
- [ ] 4.4 Implementar `layout.ts` com ELK para carga e reorganização, e posicionamento livre para nós novos, com testes das funções puras
- [ ] 4.5 Cobrir com testes os cenários de projeção das specs: 1:1, 1:N, N:N, junção criada e junção removida

## 5. Store e persistência

- [ ] 5.1 Criar o store Zustand com texto, modelo, diagnósticos, trechos não interpretados, vista, seleção, posições e aviso, e testar as ações básicas
- [ ] 5.2 Implementar o pipeline de análise com debounce de 250 ms e testar que digitar atualiza o modelo sem ação de salvar
- [ ] 5.3 Implementar persistência em `localStorage` com validação, fallback para o exemplo e aviso, e testar recarga e dados corrompidos
- [ ] 5.4 Criar o exemplo da biblioteca e a ação de carregar com confirmação, e testar substituição, cancelamento e editor vazio
- [ ] 5.5 Implementar o estado vazio com instruções e testar a renderização
- [ ] 5.6 Documentar o formato persistido e o fluxo de exemplo no README, e verificar que os testes cobrem o formato

## 6. Editor

- [ ] 6.1 Montar o CodeMirror com `StreamLanguage` usando as lexemes compartilhadas, e verificar visualmente o destaque de palavras-chave, tipos, modificadores e comentários
- [ ] 6.2 Integrar `@codemirror/lint` ao `analyze` com debounce, e verificar que erros aparecem como sublinhado e marcador de gutter
- [ ] 6.3 Implementar o painel de erros com mensagem e localização, navegação por clique e estado sem erros, com testes de Testing Library
- [ ] 6.4 Implementar a seleção do editor para o store, localizando a menor entidade ou campo sob o cursor, e testar a ação
- [ ] 6.5 Implementar a API imperativa para selecionar um intervalo a partir do canvas ou do painel, e testar que o cursor se move
- [ ] 6.6 Adicionar placeholder de instruções para editor vazio e verificar o estado visual
- [ ] 6.7 Documentar o uso do editor no README e verificar que a documentação corresponde ao comportamento

## 7. Canvas

- [ ] 7.1 Montar o React Flow com pan e zoom e os nós de entidade e tabela, e verificar navegação e renderização
- [ ] 7.2 Implementar arestas com cardinalidade, destaque de erro, tracejado para referência não resolvida e autoaresta, com verificação visual e testes de projeção
- [ ] 7.3 Implementar a tabela gerada com selo "gerada" e estilo distinto, e verificar com o exemplo N:N
- [ ] 7.4 Implementar a faixa de erros com blocos vermelhos para trechos não interpretados, e verificar que os blocos somem ao corrigir o texto
- [ ] 7.5 Implementar o layout inicial, o posicionamento de nós novos, o arraste e a reorganização, e testar a preservação de posição
- [ ] 7.6 Implementar a seleção do canvas para o editor e o destaque da forma selecionada, verificando os dois sentidos
- [ ] 7.7 Implementar a alternância conceitual/lógico preservando modelo e seleção, com testes de Testing Library
- [ ] 7.8 Documentar a legenda das formas e cores no README e verificar que a legenda corresponde ao canvas

## 8. Docker

- [ ] 8.1 Criar o Dockerfile multi-stage com os estágios `deps`, `dev`, `build` e `runtime`, e verificar `docker build` e o conteúdo da imagem final
- [ ] 8.2 Criar `docker/nginx.conf` com fallback de SPA, gzip e cache de assets, e verificar que rotas profundas abrem o app
- [ ] 8.3 Criar o healthcheck no estágio `runtime` e verificar que `docker inspect` reporta o contêiner como healthy
- [ ] 8.4 Criar o `docker-compose.yml` com o serviço de produção e o perfil de desenvolvimento, e verificar `docker compose up --build` e `docker compose --profile dev up`
- [ ] 8.5 Criar o `.dockerignore` com `node_modules`, `dist`, `.git`, `openspec` e artefatos, e verificar que o contexto não copia esses diretórios
- [ ] 8.6 Documentar comandos Docker, portas e a solução de file watching no README, e verificar os comandos documentados

## 9. Integração e aceite

- [ ] 9.1 Executar `npm run typecheck`, `npm test` e `npm run build`, e corrigir as falhas encontradas
- [ ] 9.2 Executar o fluxo completo: carregar o exemplo, alternar vistas, selecionar um campo, provocar erros e corrigi-los, verificando os estados visuais
- [ ] 9.3 Verificar a persistência recarregando a página e confirmando a restauração do texto e da vista
- [ ] 9.4 Verificar a acessibilidade básica do painel de erros e do diálogo de exemplo por teclado
- [ ] 9.5 Verificar `docker compose up --build` e o healthcheck, acessando a aplicação na porta configurada
- [ ] 9.6 Verificar o ambiente de desenvolvimento com hot reload, editando um arquivo e observando a atualização
- [ ] 9.7 Revisar o README e a documentação da gramática para garantir que cobrem o comportamento entregue

## Workflow follow-up

- Arquivar a change depois que os requisitos de revisão do projeto forem atendidos.
- Verificar o resultado arquivado.
