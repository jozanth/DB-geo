import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { EntityFlowNode } from "../../projections/types";

export function EntityNode({ data }: NodeProps<EntityFlowNode>) {
  const classes = [
    "entity-node",
    data.ghost ? "is-ghost" : "",
    data.incomplete ? "is-incomplete" : "",
    data.hasError ? "has-error" : "",
    data.highlighted ? "is-highlighted" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes}>
      <Handle type="target" position={Position.Left} />
      <header className="node-header">
        <span className="node-kind">{data.ghost ? "alvo ausente" : "entidade"}</span>
        <strong className="node-title">{data.name}</strong>
      </header>
      {data.fields.length > 0 ? (
        <ul className="node-fields">
          {data.fields.map((field) => (
            <li key={field.id} className="node-field">
              <span className="field-name">{field.name}</span>
              <span className="field-type">{field.type}</span>
              <span className="field-badges">
                {field.primaryKey ? <span className="badge pk">PK</span> : null}
                {field.referenceName ? (
                  <span className="badge fk">FK</span>
                ) : null}
                {field.unique ? <span className="badge uq">UQ</span> : null}
                {field.required ? <span className="badge nn">NN</span> : null}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="node-empty">
          {data.ghost ? "destino não encontrado" : "sem campos"}
        </p>
      )}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
