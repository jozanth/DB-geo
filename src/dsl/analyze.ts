import { createDiagnostic } from "./diagnostics";
import { parse } from "./parser";
import { validate } from "./validator";
import type { SchemaModel } from "./types";

const EMPTY_MODEL: SchemaModel = {
  entities: [],
  relations: [],
  unparsed: [],
  diagnostics: [],
};

let cachedText: string | null = null;
let cachedModel: SchemaModel | null = null;

/**
 * Analisa o texto do schema. O resultado é memoizado para o último texto,
 * porque o editor e o store podem solicitar a mesma análise no mesmo ciclo.
 * Entradas inválidas nunca lançam exceção.
 */
export function analyze(text: string): SchemaModel {
  if (cachedText === text && cachedModel) {
    return cachedModel;
  }

  let model: SchemaModel;

  try {
    model = validate(text, parse(text));
  } catch {
    model = {
      ...EMPTY_MODEL,
      diagnostics: [
        createDiagnostic(text, {
          code: "internal-error",
          message:
            "Não foi possível interpretar o texto. O modelo parcial foi mantido.",
          range: { start: 0, end: Math.max(0, text.length) },
        }),
      ],
    };
  }

  cachedText = text;
  cachedModel = model;

  return model;
}

export function clearAnalyzeCache(): void {
  cachedText = null;
  cachedModel = null;
}
