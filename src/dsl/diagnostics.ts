import type { Diagnostic, Range, Severity } from "./types";

export type Position = {
  line: number;
  column: number;
};

/**
 * Converte um offset absoluto em linha e coluna (base 1).
 * Quebras de linha `\n`, `\r\n` e `\r` são reconhecidas.
 */
export function positionAt(text: string, offset: number): Position {
  const clamped = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  let column = 1;

  for (let index = 0; index < clamped; index += 1) {
    const char = text[index];
    if (char === "\r") {
      if (text[index + 1] === "\n") {
        index += 1;
      }
      line += 1;
      column = 1;
    } else if (char === "\n") {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
  }

  return { line, column };
}

export type DiagnosticInput = {
  code: string;
  message: string;
  range: Range;
  severity?: Severity;
  entityId?: string;
  fieldId?: string;
  relationId?: string;
};

export function diagnosticId(code: string, range: Range): string {
  return `${code}:${range.start}:${range.end}`;
}

export function createDiagnostic(
  text: string,
  input: DiagnosticInput,
): Diagnostic {
  const { line, column } = positionAt(text, input.range.start);

  return {
    id: diagnosticId(input.code, input.range),
    severity: input.severity ?? "error",
    code: input.code,
    message: input.message,
    range: input.range,
    line,
    column,
    entityId: input.entityId,
    fieldId: input.fieldId,
    relationId: input.relationId,
  };
}

export function compareDiagnostics(left: Diagnostic, right: Diagnostic): number {
  return (
    left.range.start - right.range.start ||
    left.range.end - right.range.end ||
    left.code.localeCompare(right.code)
  );
}
