import { describe, expect, it } from "vitest";
import { parse } from "../src/dsl/parser";
import { validate } from "../src/dsl/validator";

function run(text: string) {
  return validate(text, parse(text));
}

describe("validator", () => {
  it("mantém a primeira entidade e diagnostica a duplicada", () => {
    const text = `
      entidade A { id inteiro chave }
      entidade A { nome texto }
    `;
    const model = run(text);

    expect(model.entities).toHaveLength(1);
    expect(model.entities[0]?.fields.map((field) => field.name)).toEqual(["id"]);
    expect(model.diagnostics).toMatchObject([
      { code: "duplicate-entity", line: 3 },
    ]);
  });

  it("mantém o primeiro campo e diagnostica o duplicado", () => {
    const model = run("entidade A { id inteiro chave id texto }");

    expect(model.entities[0]?.fields).toHaveLength(1);
    expect(model.entities[0]?.fields[0]?.type).toBe("inteiro");
    expect(model.diagnostics[0]).toMatchObject({
      code: "duplicate-field",
      entityId: "entity:A",
    });
  });

  it("resolve referências e infere o tipo pela PK", () => {
    const model = run(`
      entidade Cliente { id inteiro chave }
      entidade Pedido {
        id inteiro chave
        cliente_id referencia Cliente
      }
    `);

    const pedido = model.entities.find((entity) => entity.name === "Pedido");
    const field = pedido?.fields.find((item) => item.name === "cliente_id");

    expect(field?.type).toBe("inteiro");
    expect(field?.reference?.targetId).toBe("entity:Cliente");
    expect(model.relations).toMatchObject([
      {
        cardinality: "1:N",
        sourceName: "Pedido",
        targetName: "Cliente",
        origin: "reference",
        unresolved: false,
      },
    ]);
    expect(model.diagnostics).toEqual([]);
  });

  it("preserva o tipo explícito e cria relação 1:1 para referência única", () => {
    const model = run(`
      entidade Cliente { id inteiro chave }
      entidade Perfil {
        id inteiro chave
        cliente_id texto referencia unica Cliente
      }
    `);

    const perfil = model.entities.find((entity) => entity.name === "Perfil");
    const field = perfil?.fields.find((item) => item.name === "cliente_id");

    expect(field?.type).toBe("texto");
    expect(field?.isUnique).toBe(true);
    expect(model.relations[0]?.cardinality).toBe("1:1");
  });

  it("diagnostica referência ambígua a chave primária composta", () => {
    const model = run(`
      entidade Par { a inteiro chave b inteiro chave }
      entidade Filho { id inteiro chave par_id referencia Par }
    `);

    const filho = model.entities.find((entity) => entity.name === "Filho");
    const field = filho?.fields.find((item) => item.name === "par_id");

    expect(field?.type).toBe("desconhecido");
    expect(model.diagnostics.some((item) => item.code === "ambiguous-reference")).toBe(
      true,
    );
    expect(model.relations[0]?.unresolved).toBe(false);
  });

  it("diagnostica referência a entidade sem chave primária", () => {
    const model = run(`
      entidade Solto { nome texto }
      entidade Filho { id inteiro chave solto_id referencia Solto }
    `);

    const filho = model.entities.find((entity) => entity.name === "Filho");
    const field = filho?.fields.find((item) => item.name === "solto_id");

    expect(field?.type).toBe("desconhecido");
    expect(
      model.diagnostics.some(
        (item) => item.code === "reference-without-primary-key",
      ),
    ).toBe(true);
  });

  it("marca referência não resolvida e preserva o restante do modelo", () => {
    const model = run(`
      entidade A {
        id inteiro chave
        fantasma_id referencia Fantasma
      }
      entidade B { id inteiro chave }
    `);

    expect(model.entities.map((entity) => entity.name)).toEqual(["A", "B"]);
    expect(model.relations[0]).toMatchObject({
      targetName: "Fantasma",
      unresolved: true,
    });
    expect(model.relations[0]?.targetId).toBeUndefined();
    expect(model.diagnostics.some((item) => item.code === "unknown-reference")).toBe(
      true,
    );
  });

  it("permite autorreferência 1:N", () => {
    const model = run(`
      entidade Categoria {
        id inteiro chave
        pai_id referencia Categoria
      }
    `);

    expect(model.relations).toMatchObject([
      {
        cardinality: "1:N",
        sourceName: "Categoria",
        targetName: "Categoria",
        unresolved: false,
      },
    ]);
    expect(model.relations[0]?.sourceId).toBe(model.relations[0]?.targetId);
    expect(model.diagnostics).toEqual([]);
  });

  it("remove relação N:N duplicada entre o mesmo par", () => {
    const model = run(`
      entidade A { id inteiro chave }
      entidade B { id inteiro chave }
      relacao A N:N B
      relacao B N:N A
    `);

    expect(model.relations).toHaveLength(1);
    expect(model.diagnostics).toMatchObject([{ code: "duplicate-relation" }]);
  });

  it("não cria relação N:N de uma entidade consigo mesma", () => {
    const model = run(`
      entidade A { id inteiro chave }
      relacao A N:N A
    `);

    expect(model.relations).toEqual([]);
    expect(model.diagnostics).toMatchObject([{ code: "self-relation" }]);
  });

  it("diagnostica relação N:N com origem ou destino ausente e não cria a relação", () => {
    const model = run(`
      entidade A { id inteiro chave }
      relacao A N:N Fantasma
      relacao Ausente N:N A
    `);

    expect(model.relations).toEqual([]);
    expect(model.diagnostics.map((item) => item.code).sort()).toEqual([
      "unknown-relation-source",
      "unknown-relation-target",
    ]);
  });
});
