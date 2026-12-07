import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { basicSetup } from "codemirror";
import { EditorState } from "@codemirror/state";
import {
  HighlightStyle,
  StreamLanguage,
  syntaxHighlighting,
} from "@codemirror/language";
import { linter, lintGutter } from "@codemirror/lint";
import { EditorView, placeholder } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { analyze } from "../../dsl/analyze";
import {
  isDeclaredType,
  isKeyword,
  isModifier,
} from "../../dsl/lexemes";
import { selectionAtOffset } from "../../dsl/locate";
import type { Range, Selection } from "../../dsl/types";

const dslLanguage = StreamLanguage.define({
  name: "db-geo",
  token(stream) {
    if (stream.eatSpace()) {
      return null;
    }

    if (stream.match("#")) {
      stream.skipToEnd();
      return "comment";
    }

    if (stream.match("{")) {
      return "punctuation";
    }

    if (stream.match("}")) {
      return "punctuation";
    }

    if (stream.match(/N:N/)) {
      return "atom";
    }

    if (stream.match(/[\p{L}_][\p{L}\p{N}_]*/u)) {
      const word = stream.current();

      if (isKeyword(word)) {
        return "keyword";
      }
      if (isDeclaredType(word)) {
        return "typeName";
      }
      if (isModifier(word)) {
        return "modifier";
      }

      return "variableName";
    }

    stream.next();
    return "invalid";
  },
  tokenTable: {
    modifier: tags.modifier,
  },
});

const highlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: "#6d28d9", fontWeight: "600" },
  { tag: tags.typeName, color: "#0f766e" },
  { tag: tags.modifier, color: "#b45309", fontWeight: "600" },
  { tag: tags.comment, color: "#64748b", fontStyle: "italic" },
  { tag: tags.atom, color: "#be123c", fontWeight: "700" },
  { tag: tags.variableName, color: "#1e293b" },
  { tag: tags.invalid, color: "#dc2626", textDecoration: "underline wavy" },
]);

const editorTheme = EditorView.theme({
  "&": {
    height: "100%",
    fontSize: "13px",
    backgroundColor: "#ffffff",
  },
  ".cm-scroller": {
    fontFamily:
      '"JetBrains Mono", "Fira Code", "Cascadia Code", Consolas, monospace',
    lineHeight: "1.6",
  },
  ".cm-content": {
    padding: "12px 0",
  },
  ".cm-gutters": {
    backgroundColor: "#f8fafc",
    color: "#94a3b8",
    borderRight: "1px solid #e2e8f0",
  },
  ".cm-activeLine": {
    backgroundColor: "#f1f5f9",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "#e2e8f0",
  },
  "&.cm-focused": {
    outline: "none",
  },
});

const dslLinter = linter(
  (view) => {
    const text = view.state.doc.toString();

    return analyze(text).diagnostics.map((diagnostic) => ({
      from: Math.min(diagnostic.range.start, text.length),
      to: Math.min(diagnostic.range.end, text.length),
      severity: diagnostic.severity,
      message: diagnostic.message,
      source: diagnostic.code,
    }));
  },
  { delay: 250 },
);

function sameSelection(
  left: Selection | null,
  right: Selection | null,
): boolean {
  if (!left || !right) {
    return left === right;
  }

  return (
    left.kind === right.kind &&
    left.id === right.id &&
    left.range.start === right.range.start &&
    left.range.end === right.range.end
  );
}

export type EditorPaneHandle = {
  focusRange: (range: Range) => void;
};

type EditorPaneProps = {
  text: string;
  selection: Selection | null;
  onChange: (text: string) => void;
  onSelect: (selection: Selection | null) => void;
};

export const EditorPane = forwardRef<EditorPaneHandle, EditorPaneProps>(
  function EditorPane({ text, selection, onChange, onSelect }, ref) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const viewRef = useRef<EditorView | null>(null);
    const syncingRef = useRef(false);
    const lastLocalSelection = useRef<Selection | null>(null);
    const lastExternalSelection = useRef<Selection | null>(null);

    useImperativeHandle(ref, () => ({
      focusRange(range: Range) {
        const view = viewRef.current;

        if (!view) {
          return;
        }

        view.dispatch({
          selection: {
            anchor: Math.min(range.start, view.state.doc.length),
            head: Math.min(range.end, view.state.doc.length),
          },
          scrollIntoView: true,
        });
        view.focus();
      },
    }));

    useEffect(() => {
      const host = hostRef.current;

      if (!host) {
        return;
      }

      const state = EditorState.create({
        doc: text,
        extensions: [
          basicSetup,
          dslLanguage,
          syntaxHighlighting(highlightStyle),
          lintGutter(),
          dslLinter,
          placeholder(
            "Digite seu schema. Exemplo: entidade Cliente { id inteiro chave }",
          ),
          editorTheme,
          EditorView.updateListener.of((update) => {
            if (syncingRef.current) {
              return;
            }

            if (update.docChanged) {
              onChange(update.state.doc.toString());
            }

            if (update.selectionSet || update.docChanged) {
              const model = analyze(update.state.doc.toString());
              const next = selectionAtOffset(
                model,
                update.state.selection.main.head,
              );
              lastLocalSelection.current = next;
              onSelect(next);
            }
          }),
        ],
      });

      const view = new EditorView({ state, parent: host });
      viewRef.current = view;

      return () => {
        view.destroy();
        viewRef.current = null;
      };
      // O editor é criado uma única vez; os valores iniciais vêm do store.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      const view = viewRef.current;

      if (!view || view.state.doc.toString() === text) {
        return;
      }

      syncingRef.current = true;
      view.dispatch({
        changes: {
          from: 0,
          to: view.state.doc.length,
          insert: text,
        },
      });
      syncingRef.current = false;
    }, [text]);

    useEffect(() => {
      const view = viewRef.current;

      if (!view || !selection) {
        return;
      }

      if (
        sameSelection(selection, lastLocalSelection.current) ||
        sameSelection(selection, lastExternalSelection.current)
      ) {
        return;
      }

      syncingRef.current = true;
      view.dispatch({
        selection: {
          anchor: Math.min(selection.range.start, view.state.doc.length),
          head: Math.min(selection.range.end, view.state.doc.length),
        },
        scrollIntoView: true,
      });
      syncingRef.current = false;
      lastExternalSelection.current = selection;
      view.focus();
    }, [selection]);

    return <div className="editor-host" ref={hostRef} />;
  },
);
