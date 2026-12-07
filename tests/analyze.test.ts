import { beforeEach, describe, expect, it } from "vitest";
import { analyze, clearAnalyzeCache } from "../src/dsl/analyze";

beforeEach(() => {
  clearAnalyzeCache();
});

describe("analyze", () => {
  it("devolve modelo, diagnósticos e trechos não interpretados", () => {
    const model = analyze("texto solto\nentidade A { id inteiro chave }");

    expect(model.entities).toHaveLength(1);
    expect(model.unparsed).toHaveLength(1);
    expect(model.diagnostics.length).toBeGreaterThan(0);
  });

  it("integra a validação semântica ao modelo parcial", () => {
    const model = analyze(`
      entidade A {
        id inteiro chave
        fantasma_id referencia Fantasma
      }
      entidade B { id inteiro chave }
    `);

    expect(model.entities.map((entity) => entity.name)).toEqual(["A", "B"]);
    expect(model.relations[0]).toMatchObject({ unresolved: true });
    expect(model.diagnostics.some((item) => item.code === "unknown-reference")).toBe(
      true,
    );
  });

  it("memoiza o resultado para o mesmo texto", () => {
    const first = analyze("entidade A { id inteiro }");
    const second = analyze("entidade A { id inteiro }");

    expect(second).toBe(first);
    expect(analyze("entidade B { id inteiro }")).not.toBe(first);
  });

  it("nunca lança exceção para o corpus inválido", () => {
    const corpus = [
      "",
      "entidade",
      "entidade A {",
      "entidade A { id",
      "referencia",
      "relacao N:N",
      "}}}}",
      "\u0000\u0001",
      "entidade A { id inteiro chave }\nentidade A { id texto }",
    ];

    for (const input of corpus) {
      expect(() => analyze(input)).not.toThrow();
      expect(analyze(input).diagnostics).toBeDefined();
    }
  });
});
