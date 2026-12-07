import { describe, expect, it } from "vitest";
import { analyze } from "../src/dsl/analyze";
import { selectionAtOffset } from "../src/dsl/locate";

const text = `entidade Cliente {
  id inteiro chave
  nome texto
}`;
const model = analyze(text);

describe("selectionAtOffset", () => {
  it("seleciona o campo quando o cursor está dentro dele", () => {
    const offset = text.indexOf("nome") + 1;
    const selection = selectionAtOffset(model, offset);

    expect(selection).toMatchObject({
      kind: "field",
      id: "field:Cliente.nome",
    });
  });

  it("seleciona a entidade quando o cursor está fora dos campos", () => {
    const selection = selectionAtOffset(model, 2);

    expect(selection).toMatchObject({
      kind: "entity",
      id: "entity:Cliente",
    });
  });

  it("retorna null fora de qualquer entidade", () => {
    expect(selectionAtOffset(model, text.length + 10)).toBeNull();
  });

  it("prefere o menor intervalo em limites compartilhados", () => {
    const offset = text.indexOf("id inteiro");
    const selection = selectionAtOffset(model, offset);

    expect(selection?.kind).toBe("field");
  });
});
