import { describe, expect, it } from "vitest";
import { parse } from "../src/dsl/parser";

describe("parser", () => {
  it("interpreta entidades multi-linha com campos e modificadores", () => {
    const model = parse(`
      entidade Cliente {
        id inteiro chave
        nome texto obrigatorio
        email texto unico
      }
    `);

    expect(model.diagnostics).toEqual([]);
    expect(model.entities).toHaveLength(1);
    expect(model.entities[0]?.name).toBe("Cliente");
    expect(model.entities[0]?.fields).toMatchObject([
      { name: "id", type: "inteiro", isPrimaryKey: true, isRequired: false },
      { name: "nome", type: "texto", isPrimaryKey: false, isRequired: true },
      { name: "email", type: "texto", isUnique: true },
    ]);
  });

  it("aceita uma entidade inteira em uma linha", () => {
    const model = parse("entidade Cliente { id inteiro chave nome texto }");

    expect(model.diagnostics).toEqual([]);
    expect(model.entities[0]?.fields.map((field) => field.name)).toEqual([
      "id",
      "nome",
    ]);
  });

  it("interpreta referências com e sem tipo explícito", () => {
    const model = parse(`
      entidade Cliente { id inteiro chave }
      entidade Pedido {
        id inteiro chave
        cliente_id inteiro referencia Cliente
        perfil_id referencia unica Cliente
      }
    `);

    expect(model.diagnostics).toEqual([]);
    const pedido = model.entities.find((entity) => entity.name === "Pedido");
    expect(pedido?.fields[1]).toMatchObject({
      name: "cliente_id",
      type: "inteiro",
      reference: { targetName: "Cliente", unique: false },
    });
    expect(pedido?.fields[2]).toMatchObject({
      name: "perfil_id",
      type: "desconhecido",
      isUnique: true,
      reference: { targetName: "Cliente", unique: true },
    });
  });

  it("interpreta relações N:N", () => {
    const model = parse("relacao Livro N:N Categoria");

    expect(model.diagnostics).toEqual([]);
    expect(model.relations).toMatchObject([
      {
        cardinality: "N:N",
        sourceName: "Livro",
        targetName: "Categoria",
        origin: "explicit",
      },
    ]);
  });

  it("mantém o campo com tipo desconhecido e emite diagnóstico", () => {
    const model = parse("entidade A { nome varchar }");

    expect(model.entities[0]?.fields[0]).toMatchObject({
      name: "nome",
      type: "desconhecido",
    });
    expect(model.diagnostics[0]).toMatchObject({
      code: "unknown-type",
      entityId: "entity:A",
    });
  });

  it("fecha entidade implícita ao encontrar outra entidade", () => {
    const model = parse(`
      entidade A {
        id inteiro chave
      entidade B {
        id inteiro chave
      }
    `);

    expect(model.entities.map((entity) => entity.name)).toEqual(["A", "B"]);
    expect(model.entities[0]?.incomplete).toBe(true);
    expect(model.entities[1]?.incomplete).toBe(false);
    expect(model.diagnostics.some((item) => item.code === "unclosed-entity")).toBe(
      true,
    );
  });

  it("marca entidade não fechada no fim do texto", () => {
    const model = parse("entidade A { id inteiro }");

    expect(model.entities[0]?.incomplete).toBe(false);
    expect(model.diagnostics).toEqual([]);

    const unclosed = parse("entidade A { id inteiro");

    expect(unclosed.entities[0]?.incomplete).toBe(true);
    expect(unclosed.diagnostics[0]?.code).toBe("unclosed-entity");
  });

  it("acumula trechos de nível superior não interpretados", () => {
    const model = parse("texto solto\nentidade A { id inteiro }");

    expect(model.unparsed).toHaveLength(1);
    expect(model.unparsed[0]?.text).toBe("texto solto");
    expect(model.diagnostics.some((item) => item.code === "unparsed-block")).toBe(
      true,
    );
    expect(model.entities).toHaveLength(1);
  });

  it("reporta relação sem alvo e não cria a relação", () => {
    const model = parse("relacao Livro N:N");

    expect(model.relations).toEqual([]);
    expect(model.diagnostics[0]?.code).toBe("missing-relation-target");
  });

  it("reporta relação com cardinalidade inválida", () => {
    const model = parse("relacao Livro 1:N Categoria");

    expect(model.relations).toEqual([]);
    expect(model.diagnostics.some((item) => item.code === "invalid-relation-cardinality")).toBe(
      true,
    );
  });

  it("nunca lança exceção para entradas incompletas", () => {
    const corpus = [
      "",
      "entidade",
      "entidade {",
      "entidade A {",
      "entidade A { id",
      "relacao",
      "relacao A",
      "relacao A N:N",
      "} } }",
      "@ @ @",
      "entidade A { referencia }",
      "relacao A N:N B\nentidade A { id inteiro chave }",
    ];

    for (const input of corpus) {
      expect(() => parse(input)).not.toThrow();
    }
  });

  it("associa linha e coluna aos diagnósticos", () => {
    const model = parse("entidade A {\n  nome varchar\n}");
    const diagnostic = model.diagnostics[0];

    expect(diagnostic).toMatchObject({
      code: "unknown-type",
      line: 2,
      column: 8,
    });
  });
});
