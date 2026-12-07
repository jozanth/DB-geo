import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
} from "@xyflow/react";
import type { RelationFlowEdge } from "../../projections/types";

export function RelationEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  data,
}: EdgeProps<RelationFlowEdge>) {
  const self = data?.self ?? false;
  const hasError = data?.hasError ?? false;
  const unresolved = data?.unresolved ?? false;
  let path: string;
  let labelX: number;
  let labelY: number;

  if (self) {
    const loop = 100;
    path = `M ${sourceX} ${sourceY} C ${sourceX + loop} ${
      sourceY - loop
    }, ${targetX + loop} ${targetY + loop}, ${targetX} ${targetY}`;
    labelX = sourceX + loop * 0.75;
    labelY = sourceY - loop * 0.4;
  } else {
    [path, labelX, labelY] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: 12,
    });
  }

  const color = hasError || unresolved ? "#dc2626" : "#64748b";
  const isDiamond =
    data?.cardinality === "N:N" && data.kind !== "junction";

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        style={{
          stroke: color,
          strokeWidth: hasError ? 2.2 : 1.6,
          strokeDasharray: unresolved ? "6 4" : undefined,
        }}
      />
      <EdgeLabelRenderer>
        <div
          className="edge-label-anchor"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
          }}
        >
          {isDiamond ? (
            <span
              className={`edge-diamond ${hasError ? "has-error" : ""}`}
              title={`Cardinalidade ${data?.cardinality}`}
            >
              <span>{data?.cardinality}</span>
            </span>
          ) : (
            <span className={`edge-badge ${hasError ? "has-error" : ""}`}>
              {data?.cardinality}
            </span>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
