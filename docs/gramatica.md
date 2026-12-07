# Gramática da DSL

A DSL do db-geo descreve entidades, campos, tipos, modificadores e relações em
português. O texto é analisado continuamente; erros não apagam o modelo já
desenhado.

## Léxico

- **Identificadores** começam com letra Unicode ou `_` e continuam com letras,
  dígitos ou `_`. Nomes de entidades e campos diferenciam maiúsculas de
  minúsculas.
- **Palavras reservadas** são minúsculas: `entidade`, `relacao`, `referencia`,
  `unica`, `chave`, `unico` e `obrigatorio`.
- **Tipos** são `inteiro`, `texto`, `decimal`, `data` e `booleano`.
- **Comentários** começam com `#` e vão até o fim da linha.
- Espaços, tabulações e quebras de linha são ignorados. Uma entidade inteira
  pode ocupar uma única linha.
- A cardinalidade `N:N` é escrita em maiúsculas.

## Sintaxe

```
schema      := item* EOF
item        := entity | relation
entity      := "entidade" IDENT "{" field* "}"
field       := IDENT ( type | reference ) modifier*
type        := "inteiro" | "texto" | "decimal" | "data" | "booleano"
modifier    := "chave" | "unico" | "obrigatorio" | reference
reference   := "referencia" "unica"? IDENT
relation    := "relacao" IDENT "N:N" IDENT
comment     := "#" até o fim da linha
```

### Entidades e campos

```
entidade Cliente {
  id inteiro chave
  nome texto obrigatorio
  email texto unico
}
```

- `chave` marca uma chave primária. Vários campos com `chave` formam uma chave
  primária composta.
- `unico` marca um valor único.
- `obrigatorio` marca um campo que não aceita nulo.
- Um campo pode ser `chave` e `referencia` ao mesmo tempo.

### Referências

```
entidade Pedido {
  id inteiro chave
  cliente_id referencia Cliente
  perfil_id referencia unica Cliente
}
```

- `referencia` cria uma chave estrangeira para a chave primária da entidade
  alvo. A cardinalidade é `1:N`.
- `referencia unica` cria uma chave estrangeira única, representando `1:1`.
- Sem tipo explícito, o tipo da FK é inferido da chave primária da entidade
  alvo. Com tipo explícito, o tipo declarado é usado.
- Se a entidade alvo tiver zero ou mais de uma chave primária, o tipo fica
  `desconhecido` e um diagnóstico é emitido.

### Relações N:N

```
entidade Livro {
  id inteiro chave
  titulo texto
}

entidade Categoria {
  id inteiro chave
  nome texto
}

relacao Livro N:N Categoria
```

A relação N:N não declara uma tabela: a projeção lógica gera a tabela de
junção automaticamente.

## Regras semânticas

- Entidades duplicadas: a segunda declaração recebe diagnóstico e é descartada.
- Campos duplicados na mesma entidade: o segundo é descartado e recebe
  diagnóstico.
- Referência a entidade inexistente: a relação fica marcada como não resolvida e
  a visualização mostra um nó fantasma.
- Referência a entidade com chave primária composta: diagnóstico de referência
  ambígua, pois uma única coluna não representa a chave estrangeira.
- Referência a entidade sem chave primária: o tipo da FK não pode ser inferido e
  um diagnóstico é emitido.
- Relação N:N duplicada entre o mesmo par de entidades: apenas a primeira é
  mantida.
- Relação N:N de uma entidade consigo mesma: diagnóstico e relação não criada.
- Referência 1:N de uma entidade para ela mesma: permitida, com autoaresta.
- Vários campos `chave`: chave primária composta, sem diagnóstico.
- Entidade sem campos: permitida; a tabela aparece vazia.

## Recuperação e diagnósticos

O parser é tolerante e produz um modelo parcial:

- Caracteres inválidos viram tokens desconhecidos e geram diagnóstico.
- Entidade sem `}` é fechada implicitamente no próximo item ou no fim do texto
  e recebe o diagnóstico `unclosed-entity`.
- Tipo desconhecido é mantido com tipo `desconhecido` e diagnóstico
  `unknown-type`.
- Trechos de nível superior que não formam entidade nem relação aparecem em
  `unparsed` e são desenhados como blocos vermelhos.
- Referências a entidades inexistentes são marcadas como não resolvidas e
  geram um nó fantasma na visualização.

## Exemplo completo

```
# Biblioteca
entidade Autor {
  id inteiro chave
  nome texto obrigatorio
}

entidade Livro {
  id inteiro chave
  titulo texto obrigatorio
  isbn texto unico
  autor_id referencia Autor
}

entidade Categoria {
  id inteiro chave
  nome texto unico
}

entidade Usuario {
  id inteiro chave
  nome texto obrigatorio
  email texto unico
}

entidade Emprestimo {
  id inteiro chave
  usuario_id referencia Usuario
  livro_id referencia Livro
  data_emprestimo data obrigatorio
  data_devolucao data
}

relacao Livro N:N Categoria
```
