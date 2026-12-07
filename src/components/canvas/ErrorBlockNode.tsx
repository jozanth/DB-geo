import type { NodeProps } from "@xyflow/react";
import type { ErrorBlockFlowNode } from "../../projections/types";

export function ErrorBlockNode({ data }: NodeProps<ErrorBlockFlowNode>) {
  return (
    <div
      className="error-block-node"
      role="note"
      aria-label={`Trecho não interpretado na linha ${data.line}`}
    >
      <span className="error-block-line">linha {data.line}</span>
      <code className="error-block-text">{data.text}</code>
    </div>
  );
}
