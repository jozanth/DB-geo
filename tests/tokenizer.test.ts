import { describe, expect, it } from "vitest";
import { tokenize } from "../src/dsl/tokenizer";

describe("tokenizer", () => {
  it("tokeniza palavras reservadas, tipos, modificadores e identificadores", () => {
    const { tokens, diagnostics } = tokenize(
      "entidade Cliente { id inteiro chave nome texto }",
    );

    expect(tokens.map((token) => [token.kind, token.text])).toEqual([
      ["keyword", "entidade"],
      ["identifier", "Cliente"],
      ["lbrace", "{"],
      ["identifier", "id"],
      ["type", "inteiro"],
      ["modifier", "chave"],
      ["identifier", "nome"],
      ["type", "texto"],
      ["rbrace", "}"],
    ]);
    expect(tokens[0]?.range).toEqual({ start: 0, end: 8 });
    expect(tokens[1]?.line).toBe(1);
    expect(tokens[1]?.column).toBe(10);
    expect(diagnostics).toEqual([]);
  });

  it("calcula linha e coluna em múltiplas linhas", () => {
    const text = "entidade A {\n  id inteiro\n}";
    const { tokens } = tokenize(text);
    const id = tokens.find((token) => token.text === "id");

    expect(id?.line).toBe(2);
    expect(id?.column).toBe(3);
  });

  it("reconhece a cardinalidade N:N e comentários", () => {
    const { tokens, diagnostics } = tokenize(
      "# relação principal\nrelacao Livro N:N Categoria",
    );

    expect(tokens[0]).toMatchObject({
      kind: "comment",
      text: "# relação principal",
    });
    expect(tokens.some((token) => token.kind === "cardinality")).toBe(true);
    expect(diagnostics).toEqual([]);
  });

  it("aceita identificadores Unicode", () => {
    const { tokens, diagnostics } = tokenize("entidade Ação { duração decimal }");

    expect(tokens.filter((token) => token.kind === "identifier")).toHaveLength(2);
    expect(tokens.map((token) => token.text)).toContain("Ação");
    expect(tokens.map((token) => token.text)).toContain("duração");
    expect(diagnostics).toEqual([]);
  });

  it("nunca lança e reporta caracteres inválidos", () => {
    const { tokens, diagnostics } = tokenize("entidade A { @ }");

    expect(tokens.find((token) => token.kind === "unknown")?.text).toBe("@");
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({
      code: "unknown-character",
      line: 1,
      column: 14,
    });
  });
});
