# db-geo

Laboratório de modelagem de banco de dados: um editor de schema em português e um
canvas que desenha o modelo conceitual e o modelo lógico em tempo real.

O app roda inteiramente no navegador. Não há backend, execução de SQL, autenticação
nem importação de esquemas existentes.

## Requisitos

- Node.js 22+
- npm 11+
- Docker e Docker Compose (opcional, para os ambientes em contêiner)

## Desenvolvimento

```bash
npm install
npm run dev
```

O Vite sobe a aplicação em `http://localhost:5173`.

## Scripts

| Comando             | Descrição                                           |
| ------------------- | --------------------------------------------------- |
| `npm run dev`       | Ambiente de desenvolvimento com hot reload          |
| `npm run build`     | Verificação de tipos e build de produção em `dist/` |
| `npm run preview`   | Pré-visualização do build de produção               |
| `npm test`          | Testes em modo watch                                |
| `npm run test:run`  | Testes uma vez                                      |
| `npm run typecheck` | Verificação de tipos sem gerar arquivos             |

## Usando o editor

O editor aceita a DSL descrita em [`docs/gramatica.md`](docs/gramatica.md). Um
schema mínimo:

```
entidade Cliente {
  id inteiro chave
  nome texto obrigatorio
  email texto unico
}

entidade Pedido {
  id inteiro chave
  cliente_id referencia Cliente
  total decimal
}

relacao Pedido N:N Produto
```

- O destaque de sintaxe usa as mesmas lexemes do parser: palavras-chave, tipos,
  modificadores, números de cardinalidade e comentários (`#`).
- A análise roda com debounce de 250 ms. Erros aparecem sublinhados no editor,
  com marcador na gutter, e também no painel lateral.
- Clicar em uma mensagem do painel leva o cursor ao intervalo correspondente.
- Clicar em um nó ou aresta do canvas seleciona o trecho no editor. Mover o cursor
  no editor destaca a menor entidade ou campo correspondente no canvas.
- O editor vazio mostra um placeholder com um exemplo curto.

## Persistência e exemplo

O texto do editor e a vista ativa são salvos no `localStorage` do navegador com
debounce de 500 ms, sob a chave `db-geo:v1`, no formato:

```json
{
  "version": 1,
  "text": "entidade Cliente { ... }",
  "view": "conceptual"
}
```

- `view` aceita `conceptual` ou `logical`.
- Na carga, o JSON é validado. Se estiver corrompido, tiver outra versão ou uma
  vista inválida, o app abre com o exemplo da biblioteca e mostra um aviso.
- Um texto salvo com erros de sintaxe é restaurado mesmo assim; o usuário pode
  corrigi-lo.
- Se o armazenamento estiver indisponível, o app continua funcionando em memória
  e avisa quando não consegue salvar.
- O botão **Carregar exemplo** substitui o texto pelo schema da biblioteca. Com o
  editor preenchido, um diálogo nativo pede confirmação; com o editor vazio, o
  exemplo é carregado diretamente.

## Canvas

O canvas tem duas vistas do mesmo modelo:

- **Conceitual:** entidades como retângulos com nome e campos; relações como
  arestas com etiqueta de cardinalidade. Relações N:N mostram um losango no meio
  da aresta.
- **Lógico:** tabelas com colunas, tipos e selos. Relações N:N viram uma tabela de
  junção com o selo `gerada`, cabeçalho tracejado e estilo distinto.

Legenda das formas e cores:

| Elemento | Significado |
| --- | --- |
| Retângulo com cabeçalho cinza | Entidade (conceitual) ou tabela (lógico) |
| Borda tracejada cinza | Entidade ainda incompleta |
| Borda e fundo vermelhos | Entidade ou tabela com erro |
| Nó tracejado vermelho com `alvo ausente` | Referência para uma entidade que não existe |
| Aresta cinza com etiqueta | Relação `1:1` ou `1:N` |
| Losango com etiqueta `N:N` | Relação muitos-para-muitos no modelo conceitual |
| Aresta vermelha tracejada | Referência não resolvida |
| Bloco vermelho na faixa superior | Trecho do texto que não foi interpretado; mostra a linha |
| Selo `PK` | Chave primária |
| Selo `FK` | Chave estrangeira |
| Selo `UQ` | Campo único |
| Selo `NN` | Campo obrigatório |
| Selo `gerada` | Tabela de junção criada automaticamente a partir de um N:N |
| Contorno azul | Forma correspondente à seleção atual |

Arraste os nós para reposicionar. As posições manuais são mantidas por vista.
**Reorganizar** descarta as posições da vista atual e refaz o layout automático
com ELK. Nós novos são posicionados em espaços livres sem deslocar os
existentes.

## Docker

Produção (nginx, porta `8080` por padrão):

```bash
docker compose up --build
```

Acesse `http://localhost:8080`. Para outra porta, defina `PORT`:

```bash
PORT=9090 docker compose up --build
```

Desenvolvimento (Vite com hot reload, porta `5173`):

```bash
docker compose --profile dev up
```

O serviço de desenvolvimento monta o projeto em `/app`, usa um volume anônimo
para `node_modules` e define `CHOKIDAR_USEPOLLING=true` para o file watching
funcionar em bind mounts do WSL/Windows.

O `Dockerfile` tem quatro estágios:

- `deps`: instala as dependências com `npm ci`.
- `dev`: roda o Vite em `0.0.0.0:5173`.
- `build`: gera o build de produção em `dist/`.
- `runtime`: serve `dist/` com nginx, fallback de SPA, gzip e cache longo para
  assets com hash. O healthcheck consulta `http://127.0.0.1/` a cada 30 s.

O `.dockerignore` mantém `node_modules`, `dist`, `.git`, `openspec` e artefatos
fora do contexto de build.

## Estrutura

- `src/dsl/`: tokenizer, parser, validação semântica, diagnósticos e localização
  da seleção.
- `src/projections/`: projeções conceitual e lógica, faixa de erros e layout dos
  nós.
- `src/components/`: editor CodeMirror, canvas React Flow, painel de erros e
  barra de ferramentas.
- `src/app/`: composição da tela e store Zustand.
- `src/examples/`: schema de exemplo da biblioteca.
- `docs/gramatica.md`: gramática, semântica e recuperação de erros da DSL.
- `tests/`: testes unitários, de projeções, de store e de componentes.
