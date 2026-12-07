import type { Edge, Node } from "@xyflow/react";
import ELK from "elkjs/lib/elk.bundled.js";
import type { NodeSize } from "./types";

const DEFAULT_GAP = 40;

export type Box = NodeSize & {
  x: number;
  y: number;
};

function hasLayoutRows(data: unknown): data is {
  fields?: unknown[];
  columns?: unknown[];
  ghost?: boolean;
} {
  return typeof data === "object" && data !== null;
}

export function estimateNodeSize(node: Node): NodeSize {
  if (node.type === "errorBlock") {
    return { width: 240, height: 96 };
  }

  if (hasLayoutRows(node.data) && node.data.ghost === true) {
    return { width: 180, height: 80 };
  }

  const rows = hasLayoutRows(node.data)
    ? (node.data.fields?.length ?? node.data.columns?.length ?? 0)
    : 0;

  return {
    width: 220,
    height: 72 + rows * 24,
  };
}

function overlaps(
  position: { x: number; y: number },
  size: NodeSize,
  box: Box,
  gap: number,
): boolean {
  return (
    position.x < box.x + box.width + gap &&
    position.x + size.width + gap > box.x &&
    position.y < box.y + box.height + gap &&
    position.y + size.height + gap > box.y
  );
}

/**
 * Encontra uma posição livre em uma varredura de grade, sem sobrepor os
 * retângulos já ocupados. O espaçamento mínimo é `gap`.
 */
export function findFreePosition(
  occupied: Box[],
  size: NodeSize,
  gap = DEFAULT_GAP,
): { x: number; y: number } {
  const step = gap;
  const limit = 20_000;

  for (let y = 0; y < limit; y += step) {
    for (let x = 0; x < limit; x += step) {
      const position = { x, y };
      const collision = occupied.some((box) =>
        overlaps(position, size, box, gap),
      );

      if (!collision) {
        return position;
      }
    }
  }

  return { x: 0, y: limit };
}

/**
 * Preserva as posições existentes e posiciona apenas os nós novos, sem
 * sobrepor os anteriores.
 */
export function placeNewNodes(
  nodes: Node[],
  positions: Record<string, { x: number; y: number }>,
  gap = DEFAULT_GAP,
): Record<string, { x: number; y: number }> {
  const result: Record<string, { x: number; y: number }> = { ...positions };
  const occupied: Box[] = [];

  for (const node of nodes) {
    const position = result[node.id];

    if (position) {
      occupied.push({
        ...position,
        ...estimateNodeSize(node),
      });
    }
  }

  for (const node of nodes) {
    if (result[node.id]) {
      continue;
    }

    const size = estimateNodeSize(node);
    const position = findFreePosition(occupied, size, gap);
    result[node.id] = position;
    occupied.push({ ...position, ...size });
  }

  return result;
}

/**
 * Executa o ELK na carga e na reorganização. Autoarestas ficam fora do grafo
 * de layout para não confundir o algoritmo em camadas.
 */
export async function layoutWithElk(
  nodes: Node[],
  edges: Edge[],
): Promise<Record<string, { x: number; y: number }>> {
  if (nodes.length === 0) {
    return {};
  }

  const nodeIds = new Set(nodes.map((node) => node.id));
  const graphEdges = edges
    .filter(
      (edge) =>
        nodeIds.has(edge.source) &&
        nodeIds.has(edge.target) &&
        edge.source !== edge.target,
    )
    .map((edge) => ({
      id: edge.id,
      sources: [edge.source],
      targets: [edge.target],
    }));

  try {
    const elk = new ELK();
    const result = await elk.layout({
      id: "root",
      layoutOptions: {
        "elk.algorithm": "layered",
        "elk.direction": "RIGHT",
        "elk.edgeRouting": "ORTHOGONAL",
        "elk.spacing.nodeNode": "40",
        "elk.layered.spacing.nodeNodeBetweenLayers": "80",
      },
      children: nodes.map((node) => ({
        id: node.id,
        ...estimateNodeSize(node),
      })),
      edges: graphEdges,
    });

    const positions: Record<string, { x: number; y: number }> = {};

    for (const child of result.children ?? []) {
      positions[child.id] = {
        x: child.x ?? 0,
        y: child.y ?? 0,
      };
    }

    return positions;
  } catch {
    return placeNewNodes(nodes, {});
  }
}
