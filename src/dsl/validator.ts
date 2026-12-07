import { compareDiagnostics, createDiagnostic } from "./diagnostics";
import type {
  Diagnostic,
  Entity,
  Field,
  Relation,
  SchemaModel,
} from "./types";

function cloneEntity(entity: Entity): Entity {
  return {
    ...entity,
    fields: entity.fields.map((field) => ({
      ...field,
      reference: field.reference ? { ...field.reference } : undefined,
    })),
  };
}

function primaryKeys(entity: Entity): Field[] {
  return entity.fields.filter((field) => field.isPrimaryKey);
}

function pairKey(sourceName: string, targetName: string): string {
  return [sourceName, targetName].sort().join("::");
}

/**
 * Segunda passagem da análise: resolve referências, deduplica declarações e
 * produz diagnósticos semânticos. O modelo recebido não é mutado.
 */
export function validate(text: string, parsed: SchemaModel): SchemaModel {
  const diagnostics: Diagnostic[] = [...parsed.diagnostics];
  const entities: Entity[] = [];
  const entitiesByName = new Map<string, Entity>();

  for (const rawEntity of parsed.entities) {
    const existing = entitiesByName.get(rawEntity.name);

    if (existing) {
      diagnostics.push(
        createDiagnostic(text, {
          code: "duplicate-entity",
          message: `A entidade "${rawEntity.name}" já foi declarada; a primeira declaração foi mantida.`,
          range: rawEntity.range,
        }),
      );
      continue;
    }

    const entity = cloneEntity(rawEntity);
    const seenFields = new Set<string>();
    const keptFields: Field[] = [];

    for (const field of entity.fields) {
      if (seenFields.has(field.name)) {
        diagnostics.push(
          createDiagnostic(text, {
            code: "duplicate-field",
            message: `O campo "${field.name}" já existe na entidade "${entity.name}"; a primeira declaração foi mantida.`,
            range: field.range,
            entityId: entity.id,
          }),
        );
        continue;
      }

      seenFields.add(field.name);
      keptFields.push(field);
    }

    entity.fields = keptFields;
    entities.push(entity);
    entitiesByName.set(entity.name, entity);
  }

  const relations: Relation[] = [];

  for (const entity of entities) {
    for (const field of entity.fields) {
      const reference = field.reference;

      if (!reference || reference.targetName === "") {
        continue;
      }

      const target = entitiesByName.get(reference.targetName);
      const relationId = `relation:field:${entity.name}.${field.name}`;

      if (!target) {
        diagnostics.push(
          createDiagnostic(text, {
            code: "unknown-reference",
            message: `A entidade "${reference.targetName}" referenciada pelo campo "${field.name}" não foi encontrada.`,
            range: reference.range,
            entityId: entity.id,
            fieldId: field.id,
            relationId,
          }),
        );
        relations.push({
          id: relationId,
          cardinality: reference.unique ? "1:1" : "1:N",
          sourceId: entity.id,
          sourceName: entity.name,
          targetName: reference.targetName,
          origin: "reference",
          fieldId: field.id,
          range: reference.range,
          unresolved: true,
        });
        continue;
      }

      reference.targetId = target.id;

      const keys = primaryKeys(target);

      if (keys.length > 1) {
        diagnostics.push(
          createDiagnostic(text, {
            code: "ambiguous-reference",
            message: `A entidade "${target.name}" tem chave primária composta; a referência do campo "${field.name}" é ambígua.`,
            range: reference.range,
            entityId: entity.id,
            fieldId: field.id,
            relationId,
          }),
        );
      } else if (keys.length === 0) {
        diagnostics.push(
          createDiagnostic(text, {
            code: "reference-without-primary-key",
            message: `A entidade "${target.name}" não tem chave primária; o tipo da referência não pode ser inferido.`,
            range: reference.range,
            entityId: entity.id,
            fieldId: field.id,
            relationId,
          }),
        );
      }

      if (field.type === "desconhecido" && keys.length === 1) {
        const key = keys[0];
        if (key) {
          field.type = key.type;
        }
      }

      relations.push({
        id: relationId,
        cardinality: reference.unique ? "1:1" : "1:N",
        sourceId: entity.id,
        targetId: target.id,
        sourceName: entity.name,
        targetName: target.name,
        origin: "reference",
        fieldId: field.id,
        range: reference.range,
        unresolved: false,
      });
    }
  }

  const seenPairs = new Set<string>();

  for (const relation of parsed.relations) {
    if (relation.sourceName === relation.targetName) {
      diagnostics.push(
        createDiagnostic(text, {
          code: "self-relation",
          message: `A relação N:N da entidade "${relation.sourceName}" consigo mesma não é permitida.`,
          range: relation.range,
          relationId: relation.id,
        }),
      );
      continue;
    }

    const source = entitiesByName.get(relation.sourceName);
    const target = entitiesByName.get(relation.targetName);

    if (!source) {
      diagnostics.push(
        createDiagnostic(text, {
          code: "unknown-relation-source",
          message: `A entidade "${relation.sourceName}" da relação N:N não foi encontrada.`,
          range: relation.range,
          relationId: relation.id,
        }),
      );
      continue;
    }

    if (!target) {
      diagnostics.push(
        createDiagnostic(text, {
          code: "unknown-relation-target",
          message: `A entidade "${relation.targetName}" da relação N:N não foi encontrada.`,
          range: relation.range,
          relationId: relation.id,
        }),
      );
      continue;
    }

    const key = pairKey(source.name, relation.targetName);

    if (seenPairs.has(key)) {
      diagnostics.push(
        createDiagnostic(text, {
          code: "duplicate-relation",
          message: `A relação N:N entre "${source.name}" e "${relation.targetName}" já foi declarada.`,
          range: relation.range,
          relationId: relation.id,
        }),
      );
      continue;
    }

    seenPairs.add(key);

    relations.push({
      ...relation,
      sourceId: source.id,
      targetId: target.id,
      unresolved: false,
    });
  }

  diagnostics.sort(compareDiagnostics);

  return {
    entities,
    relations,
    unparsed: parsed.unparsed,
    diagnostics,
  };
}
