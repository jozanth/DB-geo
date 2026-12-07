# containerized-deployment Specification

## Purpose

Garante que o laboratório seja construído, distribuído e executado em contêineres Docker, com ambientes reproduzíveis de produção e desenvolvimento.

## Requirements

### Requirement: Imagem de produção

O sistema SHALL ser distribuído como uma imagem Docker de produção que serve a aplicação web compilada em uma porta documentada.

#### Scenario: Construção da imagem

- **WHEN** o comando de construção da imagem é executado
- **THEN** a imagem é criada com a aplicação compilada

#### Scenario: Execução da imagem

- **WHEN** um contêiner é iniciado a partir da imagem de produção
- **THEN** a aplicação fica acessível na porta documentada

### Requirement: Orquestração com Docker Compose

O sistema SHALL fornecer um arquivo Docker Compose que constrói e executa a aplicação com um único comando e permite configurar a porta exposta.

#### Scenario: Subir a aplicação

- **WHEN** o usuário executa o comando de inicialização do Docker Compose
- **THEN** a aplicação é construída e fica acessível no endereço local

#### Scenario: Porta configurável

- **WHEN** o usuário define uma porta diferente para a aplicação
- **THEN** o serviço é exposto nessa porta sem alterar a imagem

### Requirement: Ambiente de desenvolvimento containerizado

O sistema SHALL fornecer um ambiente de desenvolvimento em contêiner que executa o servidor de desenvolvimento com recarregamento automático e utiliza o código-fonte do projeto.

#### Scenario: Recarregamento automático

- **WHEN** um arquivo-fonte é alterado com o ambiente de desenvolvimento em execução
- **THEN** a aplicação reflete a alteração sem exigir a reconstrução da imagem

### Requirement: Healthcheck

O contêiner de produção SHALL declarar um healthcheck que reporta estado saudável quando a aplicação responde na porta configurada.

#### Scenario: Contêiner saudável

- **WHEN** a aplicação está respondendo dentro do contêiner
- **THEN** o healthcheck reporta o estado saudável

#### Scenario: Contêiner não saudável

- **WHEN** a aplicação deixa de responder dentro do contêiner
- **THEN** o healthcheck reporta o estado não saudável

### Requirement: Build reproduzível

O build da imagem SHALL usar o arquivo de lock de dependências e SHALL excluir dependências instaladas e artefatos de build do contexto Docker.

#### Scenario: Dependências determinísticas

- **WHEN** a imagem é construída
- **THEN** as dependências são instaladas a partir do arquivo de lock do projeto

#### Scenario: Contexto enxuto

- **WHEN** o contexto Docker é montado
- **THEN** diretórios de dependências e artefatos de build não são copiados para a imagem
