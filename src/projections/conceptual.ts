import type { Diagnostic, SchemaModel } from "../dsl/types";
import type {
  ConceptualProjection,
  EntityFlowNode,
  EntityNodeData,
  RelationFlowEdge,
} from "./types";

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

/**
 * Projeção conceitual: entidades como nós, referências e relações N:N como
 * arestas com cardinalidade. Alvos não resolvidos viram nós fantasmas.
 */
export function buildConceptual(model: SchemaModel): ConceptualProjection {
  const nodes: EntityFlowNode[] = [];
  const edges: RelationFlowEdge[] = [];
  const ghosts = new Map<string, EntityFlowNode>();

  for (const entity of model.entities) {
    const data: EntityNodeData = {
      name: entity.name,
      fields: entity.fields.map((field) => ({
        id: field.id,
        name: field.name,
        type: field.type,
        primaryKey: field.isPrimaryKey,
        unique: field.isUnique,
        required: field.isRequired,
        referenceName: field.reference?.targetName,
      })),
      incomplete: entity.incomplete,
      hasError: hasEntityError(model.diagnostics, entity.id),
      ghost: false,
      highlighted: false,
      selection: {
        kind: "entity",
        id: entity.id,
        range: entity.range,
      },
    };

    nodes.push({
      id: entity.id,
      type: "entity",
      position: { x: 0, y: 0 },
      data,
    });
  }

  for (const relation of model.relations) {
    const targetId = relation.targetId ?? ghostId(relation.targetName);

    if (!relation.targetId) {
      if (!ghosts.has(relation.targetName)) {
        const ghost: EntityFlowNode = {
          id: targetId,
          type: "entity",
          position: { x: 0, y: 0 },
          data: {
            name: relation.targetName,
            fields: [],
            incomplete: true,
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
    }

    const selection =
      relation.origin === "reference" && relation.fieldId
        ? {
            kind: "field" as const,
            id: relation.fieldId,
            range: relation.range,
          }
        : {
            kind: "relation" as const,
            id: relation.id,
            range: relation.range,
          };

    edges.push({
      id: `conceptual:${relation.id}`,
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
        kind: relation.origin,
        selection,
      },
    });
  }

  return { nodes, edges };
}
