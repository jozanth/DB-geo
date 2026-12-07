import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { TableFlowNode } from "../../projections/types";

export function TableNode({ data }: NodeProps<TableFlowNode>) {
  const classes = [
    "table-node",
    data.generated ? "is-generated" : "",
    data.ghost ? "is-ghost" : "",
    data.hasError ? "has-error" : "",
    data.highlighted ? "is-highlighted" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes}>
      <Handle type="target" position={Position.Left} />
      <header className="node-header">
        <span className="node-kind">
          {data.ghost ? "alvo ausente" : data.generated ? "tabela gerada" : "tabela"}
        </span>
        <strong className="node-title">{data.name}</strong>
        {data.generated ? <span className="badge generated">gerada</span> : null}
      </header>
      {data.columns.length > 0 ? (
        <ul className="node-columns">
          {data.columns.map((column) => (
            <li key={column.id} className="node-column">
              <span className="column-name">{column.name}</span>
              <span className="column-type">{column.type}</span>
              <span className="field-badges">
                {column.primaryKey ? <span className="badge pk">PK</span> : null}
                {column.foreignKey ? <span className="badge fk">FK</span> : null}
                {column.unique ? <span className="badge uq">UQ</span> : null}
                {column.required ? <span className="badge nn">NN</span> : null}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="node-empty">
          {data.ghost ? "destino não encontrado" : "sem colunas"}
        </p>
      )}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
