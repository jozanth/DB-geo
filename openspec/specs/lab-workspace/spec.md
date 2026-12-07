# lab-workspace Specification

## Purpose

Compõe a experiência do laboratório, organizando editor e canvas na tela, coordenando a seleção entre eles, alternando projeções e preservando o trabalho do usuário entre sessões.

## Requirements

### Requirement: Composição da tela

O sistema SHALL exibir editor e canvas simultaneamente em telas largas e SHALL empilhá-los verticalmente em telas estreitas.

#### Scenario: Tela larga

- **WHEN** a aplicação é aberta em uma tela larga
- **THEN** o editor e o canvas ficam visíveis lado a lado

#### Scenario: Tela estreita

- **WHEN** a aplicação é aberta em uma tela estreita
- **THEN** o editor e o canvas são empilhados sem sobreposição

### Requirement: Alternância de projeções

O sistema SHALL permitir alternar entre as projeções conceitual e lógica sem perder o texto, o modelo ou a seleção atual.

#### Scenario: Troca de projeção

- **WHEN** o usuário alterna da projeção conceitual para a lógica
- **THEN** o canvas exibe a nova projeção mantendo o mesmo modelo

#### Scenario: Seleção preservada

- **WHEN** o usuário alterna a projeção com uma entidade selecionada
- **THEN** a entidade continua selecionada na nova projeção

### Requirement: Destaque cruzado

O sistema SHALL sincronizar a seleção entre editor e canvas: posicionar o cursor em uma entidade ou campo SHALL destacar a forma correspondente, e acionar uma forma SHALL selecionar o trecho de texto que a originou.

#### Scenario: Do editor para o canvas

- **WHEN** o cursor está sobre o nome de um campo no editor
- **THEN** a tabela ou entidade correspondente é destacada no canvas

#### Scenario: Do canvas para o editor

- **WHEN** o usuário clica em uma forma no canvas
- **THEN** o editor seleciona o trecho de texto que originou essa forma

### Requirement: Persistência local

O sistema SHALL salvar automaticamente o texto e a projeção ativa no armazenamento local do navegador e SHALL restaurá-los ao recarregar a página.

#### Scenario: Restauração após recarregar

- **WHEN** o usuário recarrega a página
- **THEN** o texto e a projeção ativa são restaurados

#### Scenario: Dados locais inválidos

- **WHEN** o conteúdo salvo localmente não puder ser lido
- **THEN** o sistema inicia com o exemplo padrão e informa que os dados anteriores não puderam ser restaurados

### Requirement: Exemplo carregável

O sistema SHALL oferecer pelo menos um modelo de exemplo que, ao ser carregado, substitui o texto e atualiza o canvas, pedindo confirmação quando o editor já contiver texto.

#### Scenario: Carregar exemplo

- **WHEN** o usuário aciona o carregamento do exemplo com o editor vazio
- **THEN** o texto do exemplo é inserido e o canvas é atualizado

#### Scenario: Confirmação antes de substituir

- **WHEN** o usuário aciona o carregamento do exemplo com texto já presente
- **THEN** o sistema pede confirmação antes de substituir o conteúdo

#### Scenario: Cancelar a substituição

- **WHEN** o usuário cancela a confirmação
- **THEN** o texto atual permanece inalterado

### Requirement: Estado vazio

O sistema SHALL exibir instruções curtas de sintaxe quando o editor estiver vazio.

#### Scenario: Editor vazio

- **WHEN** o editor não contém texto
- **THEN** o sistema exibe orientações básicas para começar a modelar
