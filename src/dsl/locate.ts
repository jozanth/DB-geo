import type { SchemaModel, Selection } from "./types";

/**
 * Localiza a menor entidade ou campo que contém o cursor. Campos têm
 * prioridade sobre a entidade que os contém.
 */
export function selectionAtOffset(
  model: SchemaModel,
  offset: number,
): Selection | null {
  let best: Selection | null = null;
  let bestLength = Number.POSITIVE_INFINITY;

  for (const entity of model.entities) {
    for (const field of entity.fields) {
      const length = field.range.end - field.range.start;
      if (
        offset >= field.range.start &&
        offset <= field.range.end &&
        length < bestLength
      ) {
        best = {
          kind: "field",
          id: field.id,
          range: field.range,
        };
        bestLength = length;
      }
    }

    const entityLength = entity.range.end - entity.range.start;
    if (
      offset >= entity.range.start &&
      offset <= entity.range.end &&
      entityLength < bestLength
    ) {
      best = {
        kind: "entity",
        id: entity.id,
        range: entity.range,
      };
      bestLength = entityLength;
    }
  }

  return best;
}
