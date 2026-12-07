import { describe, expect, it } from "vitest";
import { analyze } from "../src/dsl/analyze";
import { buildErrorNodes } from "../src/projections/errors";

describe("buildErrorNodes", () => {
  it("posiciona blocos não interpretados em uma faixa no topo", () => {
    const text = "texto solto\nentidade A { id inteiro }\nmais texto";
    const model = analyze(text);
    const nodes = buildErrorNodes(text, model);

    expect(nodes).toHaveLength(2);
    expect(nodes[0]?.position).toEqual({ x: 40, y: -180 });
    expect(nodes[1]?.position).toEqual({ x: 320, y: -180 });
    expect(nodes.map((node) => node.data.line)).toEqual([1, 3]);
    expect(nodes[0]?.draggable).toBe(false);
  });

  it("trunca trechos longos", () => {
    const text = "x".repeat(120);
    const model = analyze(text);
    const nodes = buildErrorNodes(text, model);

    expect(nodes[0]?.data.text.length).toBe(80);
    expect(nodes[0]?.data.text.endsWith("...")).toBe(true);
  });
});
