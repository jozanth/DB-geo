import { CARDINALITY_NN, IDENTIFIER_AT_START_RE, classifyWord } from "./lexemes";
import { createDiagnostic, positionAt } from "./diagnostics";
import type { Diagnostic, Range, Token } from "./types";

export type TokenizeResult = {
  tokens: Token[];
  diagnostics: Diagnostic[];
};

function token(
  text: string,
  kind: Token["kind"],
  start: number,
  end: number,
): Token {
  const { line, column } = positionAt(text, start);
  return {
    kind,
    text: text.slice(start, end),
    range: { start, end },
    line,
    column,
  };
}

/**
 * Tokenizer tolerante: nunca lança exceção. Espaços em branco são ignorados,
 * comentários viram tokens próprios e caracteres desconhecidos geram tokens
 * `unknown` com diagnóstico.
 */
export function tokenize(text: string): TokenizeResult {
  const tokens: Token[] = [];
  const diagnostics: Diagnostic[] = [];
  let index = 0;

  while (index < text.length) {
    const char = text[index];

    if (char === undefined) {
      break;
    }

    if (/\s/u.test(char)) {
      index += 1;
      continue;
    }

    if (char === "#") {
      let end = index;
      while (end < text.length && text[end] !== "\n" && text[end] !== "\r") {
        end += 1;
      }
      tokens.push(token(text, "comment", index, end));
      index = end;
      continue;
    }

    if (char === "{") {
      tokens.push(token(text, "lbrace", index, index + 1));
      index += 1;
      continue;
    }

    if (char === "}") {
      tokens.push(token(text, "rbrace", index, index + 1));
      index += 1;
      continue;
    }

    if (text.startsWith(CARDINALITY_NN, index)) {
      tokens.push(
        token(text, "cardinality", index, index + CARDINALITY_NN.length),
      );
      index += CARDINALITY_NN.length;
      continue;
    }

    const identifier = IDENTIFIER_AT_START_RE.exec(text.slice(index));
    if (identifier) {
      const end = index + identifier[0].length;
      const kind = classifyWord(identifier[0]);
      tokens.push(token(text, kind, index, end));
      index = end;
      continue;
    }

    const end = index + 1;
    const unknown = token(text, "unknown", index, end);
    tokens.push(unknown);
    diagnostics.push(
      createDiagnostic(text, {
        code: "unknown-character",
        message: `Caractere não reconhecido: "${char}".`,
        range: unknown.range,
      }),
    );
    index = end;
  }

  return { tokens, diagnostics };
}

export type { Token, Range };
