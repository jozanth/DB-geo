import { positionAt } from "../dsl/diagnostics";
import type { SchemaModel } from "../dsl/types";
import type { ErrorBlockFlowNode } from "./types";

export function buildErrorNodes(
  text: string,
  model: SchemaModel,
): ErrorBlockFlowNode[] {
  return model.unparsed.map((block, index) => {
    const { line } = positionAt(text, block.range.start);
    const snippet =
      block.text.length > 80 ? `${block.text.slice(0, 77)}...` : block.text;

    return {
      id: `error:${block.id}`,
      type: "errorBlock",
      position: { x: 40 + index * 280, y: -180 },
      draggable: false,
      selectable: false,
      connectable: false,
      deletable: false,
      data: {
        line,
        text: snippet,
        diagnosticId: `unparsed-block:${block.range.start}:${block.range.end}`,
      },
    };
  });
}
