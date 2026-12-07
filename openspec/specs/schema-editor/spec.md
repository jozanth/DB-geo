# schema-editor Specification

## Purpose

Oferece a experiência de escrita do modelo, com destaque de sintaxe, análise automática do texto e apresentação clara dos erros no editor e em um painel navegável.

## Requirements

### Requirement: Edição com destaque de sintaxe

O editor SHALL destacar visualmente palavras-chave da DSL, tipos, modificadores, nomes de entidades e comentários.

#### Scenario: Palavras-chave destacadas

- **WHEN** o texto contém `entidade`, `chave` e `referencia`
- **THEN** esses termos recebem destaque visual distinto do texto comum

#### Scenario: Comentários destacados

- **WHEN** uma linha começa com `#`
- **THEN** a linha recebe um estilo visual de comentário

### Requirement: Análise ao vivo

O sistema SHALL analisar o texto automaticamente após uma breve pausa na digitação, sem exigir ação de salvar, e SHALL atualizar o modelo e os diagnósticos resultantes.

#### Scenario: Modelo atualizado durante a edição

- **WHEN** o usuário digita uma entidade válida
- **THEN** o modelo e o canvas são atualizados sem ação adicional

#### Scenario: Erro não interrompe a edição

- **WHEN** o usuário digita uma sintaxe inválida
- **THEN** o editor continua editável e exibe o diagnóstico correspondente

### Requirement: Marcação de erros no editor

O sistema SHALL marcar no editor o intervalo exato de cada diagnóstico com decoração vermelha e um indicador na margem da linha afetada.

#### Scenario: Trecho inválido destacado

- **WHEN** um diagnóstico aponta para um trecho do texto
- **THEN** esse trecho recebe destaque vermelho e a linha exibe um indicador de erro

#### Scenario: Localização consistente

- **WHEN** um diagnóstico informa linha e coluna
- **THEN** o destaque no editor começa exatamente nessa posição

### Requirement: Painel de erros navegável

O sistema SHALL listar os diagnósticos em um painel com mensagem e localização, e SHALL mover o cursor para o trecho correspondente quando um item for acionado.

#### Scenario: Navegação a partir do painel

- **WHEN** o usuário clica em um diagnóstico no painel
- **THEN** o editor posiciona o cursor no intervalo correspondente e o destaca

#### Scenario: Estado sem erros

- **WHEN** o texto não possui diagnósticos
- **THEN** o painel exibe um estado indicando que não há erros
