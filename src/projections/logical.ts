import type { Diagnostic, Relation, SchemaModel } from "../dsl/types";
import type {
  LogicalProjection,
  RelationFlowEdge,
  TableColumnView,
  TableFlowNode,
} from "./types";

export function snake(value: string): string {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_+|_+$/g, "");

  return normalized === "" ? "tabela" : normalized;
}

function uniqueTableName(base: string, used: Set<string>): string {
  if (!used.has(base)) {
    return base;
  }

  let candidate = `${base}_juncao`;

  if (!used.has(candidate)) {
    return candidate;
  }

  let suffix = 2;
  while (used.has(`${candidate}_${suffix}`)) {
    suffix += 1;
  }

  return `${candidate}_${suffix}`;
}

function hasEntityError(
  diagnostics: Diagnostic[],
  entityId: string,
): boolean {
  return diagnostics.some(
    (diagnostic) =>
      diagnostic.entityId === entityId ||
      diagnostic.fieldId?.startsWith(`field:${entityId.replace("entity:", "")}.`) ===
        true,
  );
}

function ghostId(name: string): string {
  return `ghost:${name}`;
}

function junctionColumns(
  relation: Relation,
): [TableColumnView, TableColumnView] {
  const sourceBase = `${snake(relation.sourceName)}_id`;
  const targetBase = `${snake(relation.targetName)}_id`;
  const sameName = sourceBase === targetBase;

  const sourceName = sameName ? `${sourceBase}_origem` : sourceBase;
  const targetName = sameName ? `${targetBase}_destino` : targetBase;

  return [
    {
      id: `${relation.id}.source`,
      name: sourceName,
      type: "desconhecido",
      primaryKey: true,
      foreignKey: true,
      unique: false,
      required: true,
    },
    {
      id: `${relation.id}.target`,
      name: targetName,
      type: "desconhecido",
      primaryKey: true,
      foreignKey: true,
      unique: false,
      required: true,
    },
  ];
}

/**
 * Projeção lógica: entidades viram tabelas, referências viram colunas FK e
 * relações N:N resolvidas viram tabelas de junção geradas.
 */
export function buildLogical(model: SchemaModel): LogicalProjection {
  const nodes: TableFlowNode[] = [];
  const edges: RelationFlowEdge[] = [];
  const usedNames = new Set(model.entities.map((entity) => entity.name));
  const ghosts = new Map<string, TableFlowNode>();
  const entitiesById = new Map(
    model.entities.map((entity) => [entity.id, entity]),
  );

  for (const entity of model.entities) {
    nodes.push({
      id: entity.id,
      type: "table",
      position: { x: 0, y: 0 },
      data: {
        name: entity.name,
        columns: entity.fields.map((field) => ({
          id: field.id,
          name: field.name,
          type: field.type,
          primaryKey: field.isPrimaryKey,
          foreignKey: field.reference !== undefined,
          unique: field.isUnique,
          required: field.isRequired,
        })),
        generated: false,
        hasError: hasEntityError(model.diagnostics, entity.id),
        ghost: false,
        highlighted: false,
        selection: {
          kind: "entity",
          id: entity.id,
          range: entity.range,
        },
      },
    });
  }

  for (const relation of model.relations) {
    const targetId = relation.targetId ?? ghostId(relation.targetName);

    if (!relation.targetId && !ghosts.has(relation.targetName)) {
      const ghost: TableFlowNode = {
        id: targetId,
        type: "table",
        position: { x: 0, y: 0 },
        data: {
          name: relation.targetName,
          columns: [],
          generated: false,
          hasError: true,
          ghost: true,
          highlighted: false,
          selection: {
            kind: "relation",
            id: relation.id,
            range: relation.range,
          },
        },
      };
      ghosts.set(relation.targetName, ghost);
      nodes.push(ghost);
    }

    if (relation.origin === "reference") {
      edges.push({
        id: `logical:${relation.id}`,
        type: "relation",
        source: relation.sourceId,
        target: targetId,
        data: {
          cardinality: relation.cardinality,
          unresolved: relation.unresolved,
          hasError:
            relation.unresolved ||
            model.diagnostics.some(
              (diagnostic) => diagnostic.relationId === relation.id,
            ),
          self: relation.sourceId === targetId,
          kind: "reference",
          selection: relation.fieldId
            ? {
                kind: "field",
                id: relation.fieldId,
                range: relation.range,
              }
            : {
                kind: "relation",
                id: relation.id,
                range: relation.range,
              },
        },
      });
      continue;
    }

    if (relation.unresolved || !entitiesById.has(relation.sourceId)) {
      edges.push({
        id: `logical:${relation.id}`,
        type: "relation",
        source: relation.sourceId,
        target: targetId,
        data: {
          cardinality: relation.cardinality,
          unresolved: true,
          hasError: true,
          self: false,
          kind: "explicit",
          selection: {
            kind: "relation",
            id: relation.id,
            range: relation.range,
          },
        },
      });
      continue;
    }

    const tableName = uniqueTableName(
      `${snake(relation.sourceName)}_${snake(relation.targetName)}`,
      usedNames,
    );
    usedNames.add(tableName);

    const nodeId = `junction:${relation.id}`;
    const [sourceColumn, targetColumn] = junctionColumns(relation);

    nodes.push({
      id: nodeId,
      type: "table",
      position: { x: 0, y: 0 },
      data: {
        name: tableName,
        columns: [sourceColumn, targetColumn],
        generated: true,
        hasError: model.diagnostics.some(
          (diagnostic) => diagnostic.relationId === relation.id,
        ),
        ghost: false,
        highlighted: false,
        selection: {
          kind: "relation",
          id: relation.id,
          range: relation.range,
        },
      },
    });

    const junctionSelection = {
      kind: "relation" as const,
      id: relation.id,
      range: relation.range,
    };

    edges.push(
      {
        id: `logical:${relation.id}:source`,
        type: "relation",
        source: nodeId,
        target: relation.sourceId,
        data: {
          cardinality: "1:N",
          unresolved: false,
          hasError: false,
          self: false,
          kind: "junction",
          selection: junctionSelection,
        },
      },
      {
        id: `logical:${relation.id}:target`,
        type: "relation",
        source: nodeId,
        target: targetId,
        data: {
          cardinality: "1:N",
          unresolved: false,
          hasError: false,
          self: false,
          kind: "junction",
          selection: junctionSelection,
        },
      },
    );
  }

  return { nodes, edges };
}
