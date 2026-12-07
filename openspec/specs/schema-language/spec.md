# schema-language Specification

## Purpose

Define a linguagem de modelagem do db-geo, convertendo texto em um modelo de entidades, campos e relacionamentos e produzindo diagnósticos para entradas válidas, inválidas ou incompletas.

## Requirements

### Requirement: Declaração de entidades

O sistema SHALL interpretar blocos `entidade Nome { ... }`, expondo cada entidade com nome e campos no modelo.

#### Scenario: Entidade com campos

- **WHEN** o texto contém uma entidade `Cliente` com os campos `id` e `nome`
- **THEN** o modelo contém a entidade `Cliente` com os dois campos

#### Scenario: Comentários ignorados

- **WHEN** uma linha começa com `#`
- **THEN** o conteúdo dessa linha é ignorado na construção do modelo

### Requirement: Tipos e modificadores de campo

O sistema SHALL aceitar os tipos `inteiro`, `texto`, `decimal`, `data` e `booleano`, e os modificadores `chave`, `unico` e `obrigatorio`.

#### Scenario: Campo com modificadores

- **WHEN** o texto contém `email texto unico obrigatorio`
- **THEN** o campo `email` é exposto com tipo `texto`, único e obrigatório

#### Scenario: Tipo desconhecido

- **WHEN** o texto contém um campo com o tipo `inteiroo`
- **THEN** o sistema emite um diagnóstico para o tipo desconhecido e mantém o campo no modelo parcial

### Requirement: Referências entre entidades

O sistema SHALL interpretar `referencia Entidade` como chave estrangeira e criar uma relação 1:N entre a entidade referenciada e a entidade que declara o campo.

#### Scenario: Referência simples

- **WHEN** a entidade `Pedido` contém o campo `cliente referencia Cliente`
- **THEN** o modelo contém uma relação 1:N de `Cliente` para `Pedido`

#### Scenario: Referência única

- **WHEN** a entidade `Perfil` contém o campo `usuario referencia unica Usuario`
- **THEN** o modelo contém uma relação 1:1 entre `Usuario` e `Perfil`

### Requirement: Relacionamento muitos-para-muitos

O sistema SHALL interpretar `relacao A N:N B` como um relacionamento muitos-para-muitos entre as entidades `A` e `B`.

#### Scenario: Relação N:N válida

- **WHEN** o texto contém `relacao Aluno N:N Curso`
- **THEN** o modelo contém uma relação N:N entre `Aluno` e `Curso`

#### Scenario: Entidade inexistente na relação

- **WHEN** uma relação referencia uma entidade não declarada
- **THEN** o sistema emite um diagnóstico e não cria a relação

#### Scenario: Relação N:N duplicada

- **WHEN** o texto declara duas vezes a mesma relação N:N entre as mesmas entidades
- **THEN** o sistema emite um diagnóstico e mantém apenas uma relação

#### Scenario: Relação N:N de uma entidade com ela mesma

- **WHEN** o texto declara `relacao Aluno N:N Aluno`
- **THEN** o sistema emite um diagnóstico e não cria a relação

### Requirement: Validação de duplicidades

O sistema SHALL emitir diagnósticos para entidades duplicadas e para campos duplicados dentro da mesma entidade.

#### Scenario: Entidade duplicada

- **WHEN** duas entidades com o nome `Cliente` são declaradas
- **THEN** o sistema emite um diagnóstico na segunda declaração

#### Scenario: Campo duplicado

- **WHEN** uma entidade declara dois campos com o nome `id`
- **THEN** o sistema emite um diagnóstico no segundo campo

### Requirement: Diagnósticos com localização

O sistema SHALL emitir cada diagnóstico com mensagem em português, severidade e intervalo de linha e coluna correspondente ao trecho inválido.

#### Scenario: Erro de sintaxe localizado

- **WHEN** o texto contém uma declaração inválida
- **THEN** o diagnóstico informa a linha, a coluna e a mensagem do erro

### Requirement: Modelo parcial

O sistema SHALL construir um modelo parcial com as declarações válidas mesmo quando o texto contiver erros de sintaxe ou estiver incompleto.

#### Scenario: Bloco não fechado

- **WHEN** o texto declara uma entidade sem fechar o bloco com `}`
- **THEN** o modelo mantém a entidade e seus campos válidos e registra um diagnóstico para o bloco não fechado

#### Scenario: Erro em uma entidade não apaga as demais

- **WHEN** uma entidade contém um erro e outra entidade está válida
- **THEN** o modelo contém a entidade válida íntegra e a entidade com erro em estado parcial
