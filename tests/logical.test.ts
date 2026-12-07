import { describe, expect, it } from "vitest";
import { analyze } from "../src/dsl/analyze";
import { buildLogical, snake } from "../src/projections/logical";

describe("buildLogical", () => {
  it("projeta tabelas, colunas e selos", () => {
    const model = analyze(`
      entidade Cliente { id inteiro chave }
      entidade Pedido {
        id inteiro chave
        cliente_id referencia Cliente
        codigo texto unico obrigatorio
        total decimal
      }
    `);
    const projection = buildLogical(model);
    const pedido = projection.nodes.find(
      (node) => node.data.name === "Pedido",
    );

    expect(projection.nodes.map((node) => node.data.name)).toEqual([
      "Cliente",
      "Pedido",
    ]);
    expect(pedido?.data.columns).toMatchObject([
      { name: "id", primaryKey: true, foreignKey: false },
      { name: "cliente_id", foreignKey: true, type: "inteiro" },
      { name: "codigo", unique: true, required: true },
      { name: "total", type: "decimal" },
    ]);
    expect(projection.edges[0]?.data?.cardinality).toBe("1:N");
  });

  it("gera tabela de junção para N:N", () => {
    const model = analyze(`
      entidade Livro { id inteiro chave }
      entidade Categoria { id inteiro chave }
      relacao Livro N:N Categoria
    `);
    const projection = buildLogical(model);
    const junction = projection.nodes.find((node) => node.data.generated);

    expect(junction?.data.name).toBe("livro_categoria");
    expect(junction?.data.columns).toMatchObject([
      {
        name: "livro_id",
        primaryKey: true,
        foreignKey: true,
        required: true,
      },
      {
        name: "categoria_id",
        primaryKey: true,
        foreignKey: true,
        required: true,
      },
    ]);
    expect(projection.edges).toHaveLength(2);
    expect(
      projection.edges.every((edge) => edge.data?.kind === "junction"),
    ).toBe(true);
  });

  it("normaliza acentos e caracteres especiais", () => {
    expect(snake("Ação de Graça")).toBe("acao_de_graca");
    expect(snake("---")).toBe("tabela");
  });

  it("resolve colisão de nome com entidade declarada", () => {
    const model = analyze(`
      entidade Livro { id inteiro chave }
      entidade Categoria { id inteiro chave }
      entidade livro_categoria { id inteiro chave }
      entidade livro_categoria_juncao { id inteiro chave }
      relacao Livro N:N Categoria
    `);
    const projection = buildLogical(model);
    const junction = projection.nodes.find((node) => node.data.generated);

    expect(junction?.data.name).toBe("livro_categoria_juncao_2");
  });

  it("sufixa colunas quando os nomes normalizados coincidem", () => {
    const model = analyze(`
      entidade Ação { id inteiro chave }
      entidade Acao { id inteiro chave }
      relacao Ação N:N Acao
    `);
    const projection = buildLogical(model);
    const junction = projection.nodes.find((node) => node.data.generated);

    expect(junction?.data.name).toBe("acao_acao");
    expect(junction?.data.columns.map((column) => column.name)).toEqual([
      "acao_id_origem",
      "acao_id_destino",
    ]);
  });

  it("cria tabela fantasma para referência não resolvida", () => {
    const model = analyze(`
      entidade A {
        id inteiro chave
        fantasma_id referencia Fantasma
      }
    `);
    const projection = buildLogical(model);
    const ghost = projection.nodes.find((node) => node.id === "ghost:Fantasma");

    expect(ghost?.data.ghost).toBe(true);
    expect(projection.edges[0]?.target).toBe("ghost:Fantasma");
    expect(projection.edges[0]?.data?.unresolved).toBe(true);
  });

  it("não gera junção nem fantasma quando a relação N:N não resolve o destino", () => {
    const model = analyze(`
      entidade Livro { id inteiro chave }
      relacao Livro N:N Fantasma
    `);
    const projection = buildLogical(model);

    expect(projection.nodes.some((node) => node.data.generated)).toBe(false);
    expect(projection.nodes.some((node) => node.data.ghost)).toBe(false);
    expect(projection.edges).toEqual([]);
  });

  it("remove a junção quando a relação deixa de existir", () => {
    const withRelation = analyze(`
      entidade Livro { id inteiro chave }
      entidade Categoria { id inteiro chave }
      relacao Livro N:N Categoria
    `);
    const withoutRelation = analyze(`
      entidade Livro { id inteiro chave }
      entidade Categoria { id inteiro chave }
    `);

    expect(
      buildLogical(withRelation).nodes.some((node) => node.data.generated),
    ).toBe(true);
    expect(
      buildLogical(withoutRelation).nodes.some((node) => node.data.generated),
    ).toBe(false);
  });
});
