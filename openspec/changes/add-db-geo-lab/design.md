# Design

## Context

O repositório contém apenas a estrutura do OpenSpec; não há código de aplicação. Esta change introduz um frontend estático, executado inteiramente no navegador, sem backend. As restrições que moldam o desenho são: interface e DSL em português, análise em tempo real, erro tolerante com modelo parcial, duas projeções do mesmo modelo e entrega em Docker.

Os requisitos de comportamento estão nas specs e a motivação está em `proposal.md`. Este documento explica as escolhas técnicas para atendê-los.

## Goals / Non-Goals

**Goals:**

- Manter um único modelo intermediário como fonte de verdade para editor, projeção conceitual e projeção lógica.
- Isolar tokenização, parsing, validação e projeções em módulos puros, testáveis sem interface.
- Garantir que o canvas continue útil com texto parcial ou inválido.
- Manter o layout estável durante a edição, sem saltos a cada tecla.
- Entregar ambientes Docker de produção e desenvolvimento com o mesmo código.

**Non-Goals:**

- Executar SQL, conectar a banco de dados ou importar esquemas existentes.
- Backend, autenticação, colaboração ou múltiplos projetos.
- Lições guiadas e acompanhamento de progresso.
- Validar compatibilidade de tipos entre chave estrangeira e chave primária no MVP.
- Relacionamentos nomeados, atributos em relacionamentos, herança ou entidades fracas.
- Autorrelacionamentos N:N e referências a entidades com chave primária composta.

## Decisions

### Visão geral

O fluxo de dados é unidirecional até o modelo e se ramifica apenas na projeção visual:

```
 texto digitado
       |
       v
  tokenizer --> parser --> validador --> SchemaModel + Diagnosticos + NaoInterpretados
                                              |
                                 +------------+------------+
                                 v                         v
                         buildConceptual            buildLogical
                                 |                         |
                                 v                         v
                            React Flow                React Flow
```

O editor e o canvas conversam apenas por meio do store: texto, modelo, diagnósticos, seleção e vista. Nenhum componente de canvas conhece a gramática.

### Aplicação: SPA React + TypeScript + Vite

**Decisão:** aplicação single-page em React com TypeScript, empacotada pelo Vite.

**Por quê:** o ecossistema oferece as duas peças centrais do produto — um editor extensível e um canvas de nós — sem exigir servidor. TypeScript ajuda a manter o modelo e as projeções consistentes. Vite dá desenvolvimento rápido e build estático simples de servir em contêiner.

**Alternativas consideradas:**

- **Svelte:** geraria um bundle menor, mas o ecossistema de canvas e editor é menos maduro para o que precisamos.
- **Next.js:** SSR e rotas não trazem benefício para um app local de uma única tela.
- **Vanilla JS:** exigiria construir editor e canvas do zero, aumentando o escopo sem ganho didático.

### Modelo único e projeções puras

**Decisão:** o parser produz um `SchemaModel`; as funções `buildConceptual` e `buildLogical` derivam modelos de visualização sem alterar o modelo original.

```ts
type SchemaModel = {
  entities: Entity[];
  relations: Relation[];
  unparsed: UnparsedBlock[];
  diagnostics: Diagnostic[];
};

type Entity = {
  id: string;
  name: string;
  range: Range;
  fields: Field[];
  incomplete: boolean;
};

type Field = {
  id: string;
  name: string;
  type: FieldType;
  range: Range;
  isPrimaryKey: boolean;
  isUnique: boolean;
  isRequired: boolean;
  reference?: {
    targetName: string;
    targetId?: string;
    unique: boolean;
    range: Range;
  };
};

type Relation = {
  id: string;
  cardinality: "1:1" | "1:N" | "N:N";
  sourceId: string;
  targetId?: string;
  sourceName: string;
  targetName: string;
  origin: "reference" | "explicit";
  fieldId?: string;
  range: Range;
  unresolved: boolean;
};

type Diagnostic = {
  id: string;
  severity: "error" | "warning";
  code: string;
  message: string;
  range: Range;
  entityId?: string;
  fieldId?: string;
  relationId?: string;
};

type UnparsedBlock = {
  id: string;
  range: Range;
  text: string;
};
```

**Por quê:** uma única árvore de modelo evita divergência entre o que o editor valida e o que o canvas desenha. As projeções são funções puras, fáceis de testar com Vitest e de memoizar com `useMemo`.

**Alternativa considerada:** manter modelos separados para conceitual e lógico. Rejeitada porque exigiria reconciliar duas fontes de verdade e duplicaria a validação.

### Gramática da DSL

**Decisão:** gramática pequena e insensível a espaços em branco, com quebras de linha servindo apenas para encerrar comentários.

```
schema      := item* EOF
item        := entity | relation
entity      := "entidade" IDENT "{" field* "}"
field       := IDENT ( type | reference ) modifier*
type        := "inteiro" | "texto" | "decimal" | "data" | "booleano"
modifier    := "chave" | "unico" | "obrigatorio" | reference
reference   := "referencia" "unica"? IDENT
relation    := "relacao" IDENT "N:N" IDENT
comment     := "#" ate o fim da linha
```

Regras lexicais:

- Identificadores aceitam letras Unicode, dígitos e `_`, começando por letra ou `_`.
- Palavras reservadas: `entidade`, `relacao`, `referencia`, `unica`, `chave`, `unico`, `obrigatorio` e os nomes de tipo.
- Nomes de entidades e campos são case-sensitive; palavras-chave são minúsculas.
- Comentários começam com `#` e vão até o fim da linha.
- Espaços, tabulações e quebras de linha são ignorados. `entidade Cliente { id inteiro chave nome texto }` é válido em uma linha.

**Por quê:** a gramática é pequena o bastante para um parser próprio e cobre os conceitos do MVP. Não exigir quebra de linha reduz erros de formatação e simplifica o lexer.

**Tipos e inferência de FK:**

- Com tipo explícito (`cliente inteiro referencia Cliente`), o tipo declarado é usado.
- Sem tipo (`cliente referencia Cliente`), o tipo é inferido da chave primária da entidade referenciada.
- Se a entidade referenciada tiver exatamente uma chave primária, o tipo dela é usado.
- Se tiver zero ou mais de uma chave primária, o tipo fica `desconhecido` e um diagnóstico é emitido.
- Não há validação de compatibilidade entre tipo explícito da FK e tipo da PK no MVP.

**Múltiplas chaves:** vários campos `chave` na mesma entidade formam uma chave primária composta. Um campo pode ser simultaneamente `chave` e `referencia`.

### Parser tolerante

**Decisão:** tokenizer e parser próprios, em recursive descent, com recuperação explícita e produção de modelo parcial.

**Estratégia de recuperação:**

- O tokenizer nunca lança exceção; caracteres inválidos viram tokens `unknown` com diagnóstico.
- No nível superior, a sincronização ocorre em `entidade`, `relacao` ou EOF.
- Dentro de uma entidade, a sincronização ocorre em `}`, `entidade`, `relacao` ou EOF.
- Em erro de campo, o parser avança até `}`, até uma palavra-chave de nível superior ou até um identificador seguido de tipo ou `referencia`, que indica o início de um novo campo.
- Se `}` estiver ausente, a entidade é fechada implicitamente ao encontrar uma palavra-chave de nível superior ou EOF, com diagnóstico e `incomplete: true`.
- Se o token após o nome do campo não for um tipo conhecido nem `referencia`, ele é tratado como tipo `desconhecido`, o campo é mantido e um diagnóstico é emitido.
- Trechos de nível superior que não formam entidade nem relação são acumulados em `unparsed`, com intervalo e texto original.

**Diagnósticos:** cada diagnóstico carrega código estável, mensagem em português, severidade, intervalo de offsets e posição de linha/coluna calculada por um índice de posições. Sempre que possível, recebe também `entityId`, `fieldId` ou `relationId` para que o canvas saiba qual forma destacar.

**Por quê:** o produto depende de manter o desenho vivo enquanto o texto está incompleto. Um parser que falha no primeiro erro não atende ao requisito. A recuperação por sincronização é simples e previsível para uma gramática deste tamanho.

**Alternativas consideradas:**

- **Lezer:** incremental e integrado ao CodeMirror, mas a recuperação e a construção de modelo parcial ficam menos explícitas.
- **Chevrotain:** boa recuperação pronta, porém adiciona uma dependência e uma camada de abstração para uma gramática que cabe em poucas regras.
- **PEG.js/Peggy:** gramáticas ordenadas dificultam recuperação tolerante e produção de árvore parcial.

### Validação semântica

**Decisão:** uma passagem separada do parser, executada sobre a árvore sintática, resolve referências e produz diagnósticos semânticos.

Regras do MVP:

- Entidades duplicadas: diagnóstico na segunda declaração; a primeira é mantida.
- Campos duplicados na mesma entidade: diagnóstico no segundo; o primeiro é mantido.
- Referência a entidade inexistente: diagnóstico, relação marcada como `unresolved` e nó fantasma na visualização.
- Referência a entidade com chave primária composta: diagnóstico de referência ambígua, pois uma única coluna não consegue representar a FK.
- Relação N:N duplicada entre o mesmo par de entidades: diagnóstico e apenas uma relação mantida.
- Relação N:N de uma entidade com ela mesma: diagnóstico e relação não criada.
- Referência 1:N de uma entidade para ela mesma: permitida; o canvas desenha uma autoaresta.
- Vários campos `chave`: chave primária composta, sem diagnóstico.
- Entidade sem campos: permitida; a tabela aparece vazia.

**Por quê:** separar sintaxe de semântica mantém o parser simples e permite que o modelo parcial sobreviva a referências ainda não declaradas — comum enquanto o usuário digita.

### Transformação para o lógico

**Decisão:** a projeção lógica deriva tabelas das entidades e tabelas de junção das relações N:N.

Mapeamento:

- Cada entidade vira uma tabela com as colunas declaradas.
- Cada campo `chave` vira uma coluna PK; múltiplos formam PK composta.
- Cada campo com `referencia` vira uma coluna FK para a PK da entidade referenciada.
- `referencia unica` marca a coluna como FK e única, representando 1:1.
- Cada relação N:N vira uma tabela gerada com duas colunas PK/FK.
- A tabela gerada recebe o nome `snake(origem)_snake(destino)`, na ordem da declaração.
- As colunas geradas são `snake(origem)_id` e `snake(destino)_id`.
- Se o nome gerado colidir com uma entidade declarada, recebe o sufixo `_juncao`; se ainda colidir, `_2`, `_3`, e assim por diante.
- Se as duas colunas geradas tiverem o mesmo nome, recebem os sufixos `_origem` e `_destino`.
- Tabelas geradas são posicionadas depois das tabelas declaradas e exibidas com selo "gerada" e borda distinta.

**Normalização:** `snake` remove acentos com `normalize("NFD")`, descarta marcas combinantes, converte para minúsculas e troca sequências não alfanuméricas por `_`.

**Por quê:** a transformação N:N é o principal momento didático do produto. Torná-la determinística e visível ensina por que a tabela de junção existe, sem exigir que o usuário a declare.

### Layout e canvas

**Decisão:** React Flow para interação e ELK.js para layout em camadas.

**Layout:**

- ELK é executado na carga inicial e quando o usuário aciona "Reorganizar".
- A direção é horizontal (`RIGHT`), com roteamento ortogonal.
- Novas formas recebem uma posição livre por varredura de grade, com 40 px de espaçamento, sem sobrepor as existentes.
- Posições ajustadas manualmente são preservadas por vista (`conceptual` e `logical`) e por ID de nó.
- "Reorganizar" descarta as posições manuais da vista atual e roda ELK novamente.
- A câmera usa `fitView` após layout inicial, troca de vista e reorganização; não a cada tecla.

**Por quê:** auto-layout a cada alteração faz o diagrama pular e atrapalha a leitura. O híbrido — posição livre para nós novos, layout completo sob demanda — mantém estabilidade sem exigir trabalho manual.

**Alternativas consideradas:**

- **Dagre:** mais simples, porém menos controle sobre espaçamento e roteamento.
- **D3 force:** bom para grafos genéricos, ruim para diagramas de tabela que precisam de hierarquia legível.

**Nós e arestas:**

- Conceitual: entidades como retângulos com nome e lista de campos; relações como arestas com etiquetas de cardinalidade. Relações N:N recebem um losango no ponto médio da aresta.
- Lógico: tabelas com cabeçalho, colunas, tipo e selos PK/FK/UQ/NN. Tabelas geradas têm cabeçalho tracejado e selo "gerada".
- Referências não resolvidas: nó fantasma com o nome ausente e aresta vermelha tracejada.
- Trechos não interpretados: nós vermelhos em uma faixa horizontal no topo do canvas, com número de linha e trecho do texto.
- Autoarestas 1:N: aresta curvada que sai e volta ao mesmo nó, com etiqueta de cardinalidade.

**Destaque cruzado:** a seleção é um objeto `{ kind, id, range }` no store. Selecionar texto no editor localiza a menor entidade ou campo que contém o cursor e atualiza a seleção; clicar em um nó do canvas seleciona o intervalo correspondente no editor. Um guarda contra realimentação evita loops entre os dois lados.

### Editor: CodeMirror 6

**Decisão:** CodeMirror 6 com `StreamLanguage` para coloração, `@codemirror/lint` para diagnósticos e extensões próprias para o painel e a seleção.

- A coloração usa as mesmas expressões léxicas exportadas pelo tokenizer, reduzindo divergência entre destaque e parser.
- O linter chama `analyze(text)` com atraso de 250 ms. O store também chama `analyze` após o mesmo atraso; uma memoização de uma entrada por texto evita parsing duplicado.
- Diagnósticos aparecem como sublinhado vermelho e marcador na gutter.
- O painel de erros é um componente React separado, alimentado pelo store.
- O editor expõe uma API imperativa para selecionar um intervalo quando o canvas ou o painel pedem navegação.
- Texto vazio usa o placeholder do CodeMirror com instruções curtas.

**Por quê:** CodeMirror é leve, extensível e feito para diagnósticos por intervalo. Monaco seria mais pesado e traria uma experiência de IDE que não é o foco do laboratório.

**Alternativa considerada:** textarea com overlay de destaque. Mais simples, mas frágil para sincronizar rolagem, seleção e decorações.

### Estado, persistência e exemplo

**Decisão:** Zustand como store global, persistência manual em `localStorage` e exemplo embutido no bundle.

Estado principal:

```ts
type LabState = {
  text: string;
  model: SchemaModel;
  diagnostics: Diagnostic[];
  unparsed: UnparsedBlock[];
  view: "conceptual" | "logical";
  selection: Selection | null;
  positions: Record<View, Record<string, { x: number; y: number }>>;
  notice: string | null;
};
```

- `setText` atualiza o texto imediatamente e agenda a análise com debounce de 250 ms.
- A análise produz modelo, diagnósticos e trechos não interpretados em uma única chamada `analyze(text)`.
- Texto e vista ativa são salvos em `localStorage` com debounce de 500 ms, sob a chave `db-geo:v1`.
- Na carga, o JSON é validado. Se estiver corrompido ou incompatível, o app abre com o exemplo e mostra um aviso.
- Se o texto salvo tiver erros, ele é carregado mesmo assim; o usuário pode corrigi-lo.
- O botão de exemplo abre um diálogo de confirmação quando o editor já contém texto. O diálogo usa o elemento nativo `<dialog>` para foco e acessibilidade.
- O exemplo é a schema da biblioteca usado na conversa de descoberta.

**Por quê:** um store único simplifica a sincronização editor-canvas. A persistência manual permite validar o conteúdo e cair para o exemplo sem quebrar a aplicação.

### Docker

**Decisão:** imagem de produção multi-stage com servidor estático e estágio de desenvolvimento separado, orquestrados por Docker Compose.

`Dockerfile`:

```
deps    -> node:22-alpine, npm ci a partir do lockfile
dev     -> deps + codigo, expõe 5173, roda Vite com --host 0.0.0.0
build   -> deps + codigo, roda npm run build
runtime -> nginx:alpine + dist + nginx.conf, expõe 80, healthcheck
```

- O estágio padrão é `runtime`.
- O healthcheck usa `wget -qO- http://127.0.0.1/` com intervalo de 30 s, timeout de 5 s e 3 tentativas.
- `docker/nginx.conf` faz fallback de SPA para `index.html`, ativa gzip e aplica cache longo aos assets com hash.

`docker-compose.yml`:

- Serviço `app`: constrói o estágio `runtime`, publica `${PORT:-8080}:80`, reinicia com `unless-stopped`.
- Serviço `dev`: perfil `dev`, constrói o estágio `dev`, publica `5173:5173`, monta o projeto em `/app`, usa volume anônimo para `/app/node_modules` e define `CHOKIDAR_USEPOLLING=true` para recarregamento confiável em WSL/Windows.
- Comandos documentados: `docker compose up --build` para produção e `docker compose --profile dev up` para desenvolvimento.

**Por quê:** o build multi-stage mantém a imagem final pequena e sem ferramentas de build. O mesmo Dockerfile serve aos dois ambientes, evitando divergência entre desenvolvimento e produção. O polling no ambiente de desenvolvimento evita a falha clássica de file watching em bind mounts do WSL.

**Alternativas consideradas:**

- **Servir o Vite preview em produção:** simples, mas não é um servidor estático adequado e mantém ferramentas de desenvolvimento na imagem.
- **Imagem única de desenvolvimento:** reduziria arquivos, mas colocaria Node e dependências de build na imagem de produção.

### Estrutura de pastas

```
.
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── docker/
│   └── nginx.conf
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── index.html
├── src/
│   ├── main.tsx
│   ├── app/
│   │   ├── App.tsx
│   │   └── store.ts
│   ├── dsl/
│   │   ├── lexemes.ts
│   │   ├── tokenizer.ts
│   │   ├── parser.ts
│   │   ├── validator.ts
│   │   ├── analyze.ts
│   │   ├── diagnostics.ts
│   │   └── types.ts
│   ├── projections/
│   │   ├── conceptual.ts
│   │   ├── logical.ts
│   │   └── layout.ts
│   ├── components/
│   │   ├── editor/EditorPane.tsx
│   │   ├── canvas/CanvasPane.tsx
│   │   ├── canvas/EntityNode.tsx
│   │   ├── canvas/TableNode.tsx
│   │   ├── canvas/RelationEdge.tsx
│   │   ├── canvas/ErrorBlockNode.tsx
│   │   ├── errors/ErrorPanel.tsx
│   │   └── layout/Toolbar.tsx
│   ├── examples/biblioteca.ts
│   └── styles/global.css
└── tests/
    ├── tokenizer.test.ts
    ├── parser.test.ts
    ├── validator.test.ts
    ├── conceptual.test.ts
    └── logical.test.ts
```

**Por quê:** a separação `dsl/` e `projections/` mantém o núcleo independente de React. Os componentes consomem apenas modelos de visualização prontos.

### Testes

- **Unitários com Vitest:** tokenizer, parser, validador e projeções.
- **Corpus de entradas inválidas:** blocos não fechados, tipos desconhecidos, referências ausentes, relações duplicadas e texto no meio de uma palavra. O teste garante que `analyze` nunca lança e sempre devolve modelo parcial e diagnósticos.
- **Integração de store:** digitação simulada atualiza modelo, seleção e persistência.
- **Componentes com React Testing Library:** painel de erros, diálogo de exemplo e alternância de vistas.
- **Build e contêiner:** `npm run build` e `docker compose up --build` fazem parte da verificação manual de aceite.

**Por quê:** o parser tolerante é o maior risco técnico. Testá-lo antes da interface reduz retrabalho e documenta o comportamento esperado para entradas incompletas.

## Risks / Trade-offs

- **Recuperação do parser é a parte mais delicada** -> começar pelo tokenizer e pelo parser, com corpus de entradas inválidas e testes de snapshot de diagnósticos.
- **Auto-layout pode brigar com posições manuais** -> ELK apenas na carga e em "Reorganizar"; nós novos usam posição livre.
- **Destaque de sintaxe e parser podem divergir** -> compartilhar as expressões léxicas e testar os intervalos destacados.
- **File watching do Vite em Docker/WSL pode falhar** -> `CHOKIDAR_USEPOLLING=true` no serviço de desenvolvimento e documentação do comando.
- **`localStorage` pode estar indisponível ou corrompido** -> validação na carga, fallback para o exemplo e aviso visível.
- **Nomes de tabelas e colunas geradas podem colidir** -> sufixos determinísticos e testes específicos.
- **Nós fantasmas e autoarestas podem poluir o diagrama** -> estilo distinto, posicionamento isolado e remoção automática quando o erro é corrigido.
- **Sem backend, não há sincronização entre dispositivos** -> aceitável para o laboratório; exportação/importação de JSON fica para uma evolução.
- **Nginx em execução padrão** -> risco baixo para uso local; uma imagem não-root pode ser adotada em endurecimento futuro.

## Migration Plan

Projeto novo, sem migração de dados. A entrega segue esta ordem:

1. Scaffold do app, dependências e configuração de TypeScript/Vite.
2. Tokenizer, parser, validador e projeções com testes.
3. Store, editor e painel de erros.
4. Canvas conceitual e lógico, layout e destaque cruzado.
5. Persistência, exemplo e estados de erro.
6. Dockerfile, Compose, nginx e healthcheck.
7. Verificação: `npm test`, `npm run build`, `docker compose up --build` e `docker compose --profile dev up`.

Rollback: como não há banco nem migração, basta reverter a imagem ou o commit anterior. O texto do usuário vive no `localStorage` do navegador e não é afetado pelo rollback do servidor.

## Open Questions

- A representação conceitual deve mostrar atributos como elipses (notação de Chen) ou dentro do retângulo da entidade? A decisão é visual e não altera specs, modelo ou tarefas.
- Vale validar, no futuro, a compatibilidade entre o tipo explícito de uma FK e o tipo da PK referenciada?
- Relacionamentos nomeados e atributos em relacionamentos ficam para uma evolução; a gramática atual não os representa.
- Exportação/importação de JSON e lições guiadas são evoluções possíveis, fora do MVP.
