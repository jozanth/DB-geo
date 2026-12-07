# schema-visualization Specification

## Purpose

Transforma o modelo em duas projeções visuais — conceitual e lógica — com formas geométricas conectadas, layout automático, tabelas derivadas de relações N:N e indicação visual de erros.

## Requirements

### Requirement: Projeção conceitual

O sistema SHALL renderizar entidades como formas geométricas e relacionamentos como conexões entre elas, com a cardinalidade `1:1`, `1:N` ou `N:N` visível em cada conexão.

#### Scenario: Relação 1:N

- **WHEN** o modelo contém uma referência de `Pedido` para `Cliente`
- **THEN** o canvas exibe as duas entidades conectadas com a cardinalidade 1:N

#### Scenario: Relação N:N

- **WHEN** o modelo contém `relacao Aluno N:N Curso`
- **THEN** o canvas exibe `Aluno` e `Curso` conectados com a cardinalidade N:N

### Requirement: Projeção lógica

O sistema SHALL renderizar cada entidade como uma tabela com suas colunas e SHALL exibir marcadores de chave primária, chave estrangeira, unicidade e obrigatoriedade.

#### Scenario: Tabela com chaves

- **WHEN** uma entidade possui um campo `chave` e um campo `referencia`
- **THEN** a tabela exibe o marcador de PK no primeiro e de FK no segundo

#### Scenario: Restrições de campo

- **WHEN** um campo é declarado como `unico` e `obrigatorio`
- **THEN** a tabela exibe os marcadores correspondentes na coluna

### Requirement: Tabela de junção gerada

O sistema SHALL derivar uma tabela de junção para cada relacionamento N:N, com as chaves estrangeiras das duas entidades formando uma chave primária composta, e SHALL identificá-la visualmente como gerada.

#### Scenario: Junção criada

- **WHEN** o modelo contém `relacao Usuario N:N Livro`
- **THEN** a projeção lógica exibe uma tabela gerada com as colunas `usuario_id` e `livro_id` como PK/FK

#### Scenario: Junção removida

- **WHEN** a relação N:N que originou a tabela é removida do texto
- **THEN** a tabela de junção deixa de ser exibida

### Requirement: Layout automático e posicionamento manual

O sistema SHALL posicionar novas formas automaticamente sem sobrepor as existentes e SHALL preservar posições ajustadas manualmente até que o usuário solicite reorganização.

#### Scenario: Nova entidade posicionada

- **WHEN** uma nova entidade é adicionada ao modelo
- **THEN** sua forma aparece em uma posição livre, sem sobrepor as demais

#### Scenario: Posição manual preservada

- **WHEN** o usuário arrasta uma forma e depois adiciona outra entidade
- **THEN** a forma arrastada permanece na posição escolhida

#### Scenario: Reorganização solicitada

- **WHEN** o usuário aciona a reorganização do canvas
- **THEN** todas as formas são reposicionadas pelo layout automático

### Requirement: Estados de erro no canvas

O sistema SHALL indicar no canvas os trechos com erro: formas afetadas com borda vermelha, referências não resolvidas com conexão vermelha tracejada e trechos não interpretados como bloco vermelho, mantendo as formas válidas inalteradas.

#### Scenario: Entidade com erro

- **WHEN** uma entidade contém um diagnóstico
- **THEN** sua forma exibe borda vermelha e as demais permanecem normais

#### Scenario: Referência não resolvida

- **WHEN** um campo referencia uma entidade que não existe
- **THEN** o canvas exibe uma conexão vermelha tracejada para a referência

#### Scenario: Trecho não interpretado

- **WHEN** um trecho do texto ainda não produziu uma forma válida
- **THEN** o canvas exibe um bloco vermelho identificando o trecho não interpretado

### Requirement: Navegação no canvas

O canvas SHALL permitir ampliar, reduzir e deslocar a visualização sem alterar o modelo.

#### Scenario: Zoom e deslocamento

- **WHEN** o usuário usa os controles de zoom ou arrasta o fundo do canvas
- **THEN** a visualização muda e o modelo permanece inalterado
