import type { FieldType, TokenKind } from "./types";

export const FIELD_TYPES: readonly FieldType[] = [
  "inteiro",
  "texto",
  "decimal",
  "data",
  "booleano",
  "desconhecido",
] as const;

export const DECLARED_TYPES = FIELD_TYPES.filter(
  (type): type is Exclude<FieldType, "desconhecido"> => type !== "desconhecido",
);

export const KEYWORDS = ["entidade", "relacao", "referencia"] as const;

export const MODIFIERS = ["chave", "unico", "unica", "obrigatorio"] as const;

export const CARDINALITY_NN = "N:N";

export const IDENTIFIER_PATTERN = "[\\p{L}_][\\p{L}\\p{N}_]*";
export const IDENTIFIER_RE = new RegExp(`^${IDENTIFIER_PATTERN}$`, "u");
export const IDENTIFIER_AT_START_RE = new RegExp(`^${IDENTIFIER_PATTERN}`, "u");

export type Keyword = (typeof KEYWORDS)[number];
export type Modifier = (typeof MODIFIERS)[number];
export type DeclaredType = (typeof DECLARED_TYPES)[number];

export function isKeyword(word: string): word is Keyword {
  return (KEYWORDS as readonly string[]).includes(word);
}

export function isModifier(word: string): word is Modifier {
  return (MODIFIERS as readonly string[]).includes(word);
}

export function isDeclaredType(word: string): word is DeclaredType {
  return (DECLARED_TYPES as readonly string[]).includes(word);
}

export function isReservedWord(word: string): boolean {
  return isKeyword(word) || isModifier(word) || isDeclaredType(word);
}

export function classifyWord(word: string): TokenKind {
  if (isKeyword(word)) {
    return "keyword";
  }
  if (isDeclaredType(word)) {
    return "type";
  }
  if (isModifier(word)) {
    return "modifier";
  }
  return "identifier";
}
