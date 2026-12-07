import { describe, expect, it } from "vitest";
import { analyze } from "../src/dsl/analyze";
import { buildConceptual } from "../src/projections/conceptual";

describe("buildConceptual", () => {
  it("projeta entidades, campos e referências 1:N", () => {
    const model = analyze(`
      entidade Cliente { id inteiro chave nome texto }
      entidade Pedido {
        id inteiro chave
        cliente_id referencia Cliente
      }
    `);
    const projection = buildConceptual(model);

    expect(projection.nodes.map((node) => node.id)).toEqual([
      "entity:Cliente",
      "entity:Pedido",
    ]);
    const cliente = projection.nodes[0];
    expect(cliente?.data.fields.map((field) => field.name)).toEqual([
      "id",
      "nome",
    ]);
    expect(projection.edges).toHaveLength(1);
    expect(projection.edges[0]?.data).toMatchObject({
      cardinality: "1:N",
      unresolved: false,
      self: false,
      kind: "reference",
    });
  });

  it("representa referência única como 1:1", () => {
    const model = analyze(`
      entidade Cliente { id inteiro chave }
      entidade Perfil {
        id inteiro chave
        cliente_id referencia unica Cliente
      }
    `);
    const projection = buildConceptual(model);

    expect(projection.edges[0]?.data?.cardinality).toBe("1:1");
  });

  it("desenha autorreferência como autoaresta", () => {
    const model = analyze(`
      entidade Categoria {
        id inteiro chave
        pai_id referencia Categoria
      }
    `);
    const projection = buildConceptual(model);

    expect(projection.edges[0]?.data?.self).toBe(true);
    expect(projection.edges[0]?.source).toBe(projection.edges[0]?.target);
  });

  it("cria nó fantasma para referência não resolvida", () => {
    const model = analyze(`
      entidade A {
        id inteiro chave
        fantasma_id referencia Fantasma
      }
    `);
    const projection = buildConceptual(model);
    const ghost = projection.nodes.find((node) => node.id === "ghost:Fantasma");

    expect(ghost?.data.ghost).toBe(true);
    expect(ghost?.data.name).toBe("Fantasma");
    expect(projection.edges[0]).toMatchObject({
      source: "entity:A",
      target: "ghost:Fantasma",
      data: { unresolved: true, hasError: true },
    });
  });

  it("destaca entidades e arestas com erro", () => {
    const model = analyze(`
      entidade A {
        id inteiro chave
        fantasma_id referencia Fantasma
      }
    `);
    const projection = buildConceptual(model);
    const source = projection.nodes.find((node) => node.id === "entity:A");

    expect(source?.data.hasError).toBe(true);
    expect(projection.edges[0]?.data?.hasError).toBe(true);
  });

  it("projeta relação N:N explícita com cardinalidade", () => {
    const model = analyze(`
      entidade Livro { id inteiro chave }
      entidade Categoria { id inteiro chave }
      relacao Livro N:N Categoria
    `);
    const projection = buildConceptual(model);

    expect(projection.edges[0]?.data).toMatchObject({
      cardinality: "N:N",
      kind: "explicit",
      unresolved: false,
    });
  });
});
