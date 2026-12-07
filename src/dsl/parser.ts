import { createDiagnostic } from "./diagnostics";
import { tokenize } from "./tokenizer";
import type {
  Diagnostic,
  Entity,
  Field,
  FieldType,
  Reference,
  Relation,
  SchemaModel,
  Token,
  UnparsedBlock,
} from "./types";

const TOP_LEVEL_KEYWORDS = new Set(["entidade", "relacao"]);

function isTopLevel(token: Token | undefined): boolean {
  return (
    token !== undefined &&
    token.kind === "keyword" &&
    TOP_LEVEL_KEYWORDS.has(token.text)
  );
}

function isReferenceKeyword(token: Token | undefined): boolean {
  return token?.kind === "keyword" && token.text === "referencia";
}

class Parser {
  private readonly text: string;
  private readonly tokens: Token[];
  private readonly diagnostics: Diagnostic[];
  private readonly entities: Entity[] = [];
  private readonly relations: Relation[] = [];
  private readonly unparsed: UnparsedBlock[] = [];
  private index = 0;

  constructor(text: string) {
    this.text = text;
    const tokenized = tokenize(text);
    this.tokens = tokenized.tokens.filter((token) => token.kind !== "comment");
    this.diagnostics = [...tokenized.diagnostics];
  }

  parse(): SchemaModel {
    while (this.index < this.tokens.length) {
      const token = this.peek();

      if (token === undefined) {
        break;
      }

      if (token.kind === "keyword" && token.text === "entidade") {
        this.parseEntity();
        continue;
      }

      if (token.kind === "keyword" && token.text === "relacao") {
        this.parseRelation();
        continue;
      }

      this.parseUnparsedBlock();
    }

    return {
      entities: this.entities,
      relations: this.relations,
      unparsed: this.unparsed,
      diagnostics: this.diagnostics,
    };
  }

  private peek(offset = 0): Token | undefined {
    return this.tokens[this.index + offset];
  }

  private report(
    token: Token | undefined,
    code: string,
    message: string,
    range = token?.range,
    extra: Partial<
      Pick<Diagnostic, "severity" | "entityId" | "fieldId" | "relationId">
    > = {},
  ): void {
    if (!range) {
      return;
    }

    this.diagnostics.push(
      createDiagnostic(this.text, {
        code,
        message,
        range,
        severity: extra.severity ?? "error",
        entityId: extra.entityId,
        fieldId: extra.fieldId,
        relationId: extra.relationId,
      }),
    );
  }

  private recoverToTopLevel(): void {
    while (this.index < this.tokens.length && !isTopLevel(this.peek())) {
      this.index += 1;
    }
  }

  private parseEntity(): void {
    const startToken = this.peek();

    if (!startToken) {
      return;
    }

    this.index += 1;
    const nameToken = this.peek();

    if (!nameToken || nameToken.kind !== "identifier") {
      this.report(
        startToken,
        "missing-entity-name",
        "Declaração de entidade sem nome.",
        startToken.range,
      );
      this.recoverToTopLevel();
      return;
    }

    const name = nameToken.text;
    const entityId = `entity:${name}`;
    this.index += 1;

    if (this.peek()?.kind !== "lbrace") {
      this.report(
        nameToken,
        "missing-opening-brace",
        `A entidade "${name}" deve abrir um bloco com "{".`,
        nameToken.range,
        { entityId },
      );
    } else {
      this.index += 1;
    }

    const fields: Field[] = [];
    let incomplete = false;
    let closed = false;
    let entityEnd = nameToken.range.end;

    while (this.index < this.tokens.length) {
      const token = this.peek();

      if (token === undefined) {
        break;
      }

      if (token.kind === "rbrace") {
        this.index += 1;
        entityEnd = token.range.end;
        closed = true;
        break;
      }

      if (isTopLevel(token)) {
        incomplete = true;
        this.report(
          token,
          "unclosed-entity",
          `A entidade "${name}" não foi fechada com "}".`,
          { start: startToken.range.start, end: entityEnd },
          { entityId },
        );
        break;
      }

      if (token.kind === "identifier") {
        const field = this.parseField(name, entityId);
        fields.push(field);
        entityEnd = Math.max(entityEnd, field.range.end);
        continue;
      }

      this.report(
        token,
        "invalid-field",
        `Token inesperado "${token.text}" dentro da entidade "${name}".`,
        token.range,
        { entityId },
      );
      this.index += 1;
    }

    if (!closed && !incomplete) {
      incomplete = true;
      this.report(
        startToken,
        "unclosed-entity",
        `A entidade "${name}" não foi fechada com "}".`,
        { start: startToken.range.start, end: entityEnd },
        { entityId },
      );
    }

    this.entities.push({
      id: entityId,
      name,
      range: { start: startToken.range.start, end: entityEnd },
      fields,
      incomplete,
    });
  }

  private parseField(entityName: string, entityId: string): Field {
    const nameToken = this.peek();

    if (!nameToken) {
      throw new Error("parseField chamado sem token");
    }

    this.index += 1;
    const fieldName = nameToken.text;
    const fieldId = `field:${entityName}.${fieldName}`;
    let type: FieldType = "desconhecido";
    let fieldEnd = nameToken.range.end;
    let reference: Reference | undefined;
    let referenceSeen = false;
    let isPrimaryKey = false;
    let isUnique = false;
    let isRequired = false;

    const next = this.peek();

    if (next?.kind === "type") {
      type = next.text as FieldType;
      fieldEnd = next.range.end;
      this.index += 1;
    } else if (isReferenceKeyword(next)) {
      // Sem tipo explícito: o validador infere pela chave primária alvo.
    } else if (next?.kind === "identifier") {
      this.report(
        next,
        "unknown-type",
        `Tipo desconhecido "${next.text}" no campo "${fieldName}"; usando tipo desconhecido.`,
        next.range,
        { entityId, fieldId },
      );
      fieldEnd = next.range.end;
      this.index += 1;
    } else {
      this.report(
        nameToken,
        "missing-field-type",
        `O campo "${fieldName}" não declara um tipo.`,
        nameToken.range,
        { entityId, fieldId },
      );
    }

    while (this.index < this.tokens.length) {
      const token = this.peek();

      if (token === undefined) {
        break;
      }

      if (token.kind === "modifier") {
        if (token.text === "chave") {
          isPrimaryKey = true;
        } else if (token.text === "unico") {
          isUnique = true;
        } else if (token.text === "unica") {
          this.report(
            token,
            "unexpected-unica",
            '"unica" só é válida depois de "referencia".',
            token.range,
            { entityId, fieldId, severity: "warning" },
          );
        } else if (token.text === "obrigatorio") {
          isRequired = true;
        }
        fieldEnd = token.range.end;
        this.index += 1;
        continue;
      }

      if (isReferenceKeyword(token)) {
        const referenceStart = token.range.start;
        this.index += 1;
        let unique = false;
        let referenceEnd = token.range.end;

        const uniqueToken = this.peek();
        if (uniqueToken?.kind === "modifier" && uniqueToken.text === "unica") {
          unique = true;
          referenceEnd = uniqueToken.range.end;
          this.index += 1;
        }

        if (referenceSeen) {
          this.report(
            token,
            "duplicate-reference",
            `O campo "${fieldName}" declara mais de uma referência.`,
            { start: referenceStart, end: referenceEnd },
            { entityId, fieldId },
          );
          fieldEnd = referenceEnd;
          continue;
        }

        const target = this.peek();

        if (target?.kind === "identifier") {
          reference = {
            targetName: target.text,
            unique,
            range: { start: referenceStart, end: target.range.end },
          };
          fieldEnd = target.range.end;
          this.index += 1;
        } else {
          this.report(
            token,
            "missing-reference-target",
            `A referência do campo "${fieldName}" não informa a entidade alvo.`,
            { start: referenceStart, end: referenceEnd },
            { entityId, fieldId },
          );
          reference = {
            targetName: "",
            unique,
            range: { start: referenceStart, end: referenceEnd },
          };
        }

        referenceSeen = true;
        continue;
      }

      break;
    }

    return {
      id: fieldId,
      name: fieldName,
      type,
      range: { start: nameToken.range.start, end: fieldEnd },
      isPrimaryKey,
      isUnique: isUnique || reference?.unique === true,
      isRequired,
      reference,
    };
  }

  private parseRelation(): void {
    const startToken = this.peek();

    if (!startToken) {
      return;
    }

    this.index += 1;
    const sourceToken = this.peek();

    if (!sourceToken || sourceToken.kind !== "identifier") {
      this.report(
        startToken,
        "missing-relation-source",
        "Declaração de relação sem entidade de origem.",
        startToken.range,
      );
      this.recoverToTopLevel();
      return;
    }

    const sourceName = sourceToken.text;
    this.index += 1;
    const cardinalityToken = this.peek();

    if (!cardinalityToken || cardinalityToken.kind !== "cardinality") {
      this.report(
        cardinalityToken ?? sourceToken,
        "invalid-relation-cardinality",
        `A relação a partir de "${sourceName}" deve usar a cardinalidade N:N.`,
        cardinalityToken?.range ?? sourceToken.range,
      );
      this.recoverToTopLevel();
      return;
    }

    this.index += 1;
    const targetToken = this.peek();

    if (!targetToken || targetToken.kind !== "identifier") {
      this.report(
        cardinalityToken,
        "missing-relation-target",
        `A relação a partir de "${sourceName}" não informa a entidade de destino.`,
        cardinalityToken.range,
      );
      this.recoverToTopLevel();
      return;
    }

    this.index += 1;
    const targetName = targetToken.text;

    this.relations.push({
      id: `relation:explicit:${sourceName}:${targetName}`,
      cardinality: "N:N",
      sourceId: `entity:${sourceName}`,
      targetId: `entity:${targetName}`,
      sourceName,
      targetName,
      origin: "explicit",
      range: {
        start: startToken.range.start,
        end: targetToken.range.end,
      },
      unresolved: false,
    });
  }

  private parseUnparsedBlock(): void {
    const startToken = this.peek();

    if (!startToken) {
      return;
    }

    const startIndex = this.index;

    while (this.index < this.tokens.length && !isTopLevel(this.peek())) {
      this.index += 1;
    }

    const start = startToken.range.start;
    const last = this.tokens[this.index - 1] ?? startToken;
    const end = last.range.end;
    const text = this.text.slice(start, end);

    this.unparsed.push({
      id: `unparsed:${start}`,
      range: { start, end },
      text,
    });
    this.report(
      startToken,
      "unparsed-block",
      `Trecho não interpretado: "${text}".`,
      { start, end },
    );

    if (this.index === startIndex) {
      this.index += 1;
    }
  }
}

export function parse(text: string): SchemaModel {
  return new Parser(text).parse();
}
