import type { Edge, Node } from "@xyflow/react";
import { describe, expect, it } from "vitest";
import {
  estimateNodeSize,
  findFreePosition,
  layoutWithElk,
  placeNewNodes,
} from "../src/projections/layout";

function node(id: string, rows = 2): Node {
  return {
    id,
    type: "table",
    position: { x: 0, y: 0 },
    data: {
      name: id,
      columns: Array.from({ length: rows }, (_, index) => ({ id: `${id}.${index}` })),
      generated: false,
      hasError: false,
      ghost: false,
      selection: { kind: "entity", id, range: { start: 0, end: 0 } },
    },
  };
}

describe("layout", () => {
  it("estima o tamanho do nó pelas linhas", () => {
    expect(estimateNodeSize(node("a", 2)).height).toBe(120);
    expect(estimateNodeSize(node("a", 5)).height).toBe(192);
  });

  it("encontra a primeira posição livre", () => {
    const position = findFreePosition([], { width: 200, height: 100 });
    expect(position).toEqual({ x: 0, y: 0 });
  });

  it("desvia de um nó ocupado mantendo o espaçamento", () => {
    const occupied = [{ x: 0, y: 0, width: 200, height: 100 }];
    const size = { width: 200, height: 100 };
    const position = findFreePosition(occupied, size);

    const overlaps =
      position.x < 200 + 40 &&
      position.x + size.width + 40 > 0 &&
      position.y < 100 + 40 &&
      position.y + size.height + 40 > 0;

    expect(overlaps).toBe(false);
  });

  it("preserva posições existentes e posiciona apenas nós novos", () => {
    const nodes = [node("a"), node("b")];
    const positions = placeNewNodes(nodes, { a: { x: 500, y: 300 } });

    expect(positions.a).toEqual({ x: 500, y: 300 });
    expect(positions.b).toBeDefined();
    expect(positions.b).not.toEqual(positions.a);
  });

  it("produz posições para todos os nós com ELK", async () => {
    const nodes = [node("a"), node("b")];
    const edges: Edge[] = [
      { id: "e1", source: "a", target: "b" },
      { id: "e2", source: "a", target: "a" },
    ];
    const positions = await layoutWithElk(nodes, edges);

    expect(Object.keys(positions).sort()).toEqual(["a", "b"]);
    expect(positions.a).toBeDefined();
    expect(positions.b).toBeDefined();
  });
});
