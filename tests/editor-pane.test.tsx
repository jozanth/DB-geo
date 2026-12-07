import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { EditorView } from "@codemirror/view";
import { describe, expect, it, vi } from "vitest";
import {
  EditorPane,
  type EditorPaneHandle,
} from "../src/components/editor/EditorPane";
import { analyze } from "../src/dsl/analyze";

const text = `entidade Cliente {
  id inteiro chave
  nome texto
}`;
const model = analyze(text);

function findEditorView(): EditorView {
  const element = document.querySelector(".cm-editor");

  if (!(element instanceof HTMLElement)) {
    throw new Error("Editor do CodeMirror não encontrado");
  }

  const view = EditorView.findFromDOM(element);

  if (!view) {
    throw new Error("EditorView não encontrado");
  }

  return view;
}

describe("EditorPane", () => {
  it("renderiza o texto e o placeholder", () => {
    const { rerender } = render(
      <EditorPane
        text={text}
        selection={null}
        onChange={() => {}}
        onSelect={() => {}}
      />,
    );

    expect(findEditorView().state.doc.toString()).toBe(text);

    rerender(
      <EditorPane
        text=""
        selection={null}
        onChange={() => {}}
        onSelect={() => {}}
      />,
    );

    expect(screen.getByText(/Digite seu schema/)).toBeInTheDocument();
  });

  it("envia a menor entidade ou campo sob o cursor para o store", () => {
    const onSelect = vi.fn();
    render(
      <EditorPane
        text={text}
        selection={null}
        onChange={() => {}}
        onSelect={onSelect}
      />,
    );

    const view = findEditorView();
    const offset = text.indexOf("nome") + 1;

    act(() => {
      view.dispatch({ selection: { anchor: offset } });
    });

    expect(onSelect).toHaveBeenCalled();
    expect(onSelect.mock.calls.at(-1)?.[0]).toMatchObject({
      kind: "field",
      id: "field:Cliente.nome",
    });
  });

  it("move o cursor pela API imperativa", () => {
    const ref = createRef<EditorPaneHandle>();
    render(
      <EditorPane
        ref={ref}
        text={text}
        selection={null}
        onChange={() => {}}
        onSelect={() => {}}
      />,
    );

    act(() => {
      ref.current?.focusRange({ start: 10, end: 20 });
    });

    const selection = findEditorView().state.selection.main;
    expect(selection.from).toBe(10);
    expect(selection.to).toBe(20);
  });

  it("aplica uma seleção externa ao editor", () => {
    const field = model.entities[0]?.fields.find(
      (item) => item.name === "nome",
    );

    if (!field) {
      throw new Error("Campo de teste ausente");
    }

    const { rerender } = render(
      <EditorPane
        text={text}
        selection={null}
        onChange={() => {}}
        onSelect={() => {}}
      />,
    );

    rerender(
      <EditorPane
        text={text}
        selection={{ kind: "field", id: field.id, range: field.range }}
        onChange={() => {}}
        onSelect={() => {}}
      />,
    );

    const selection = findEditorView().state.selection.main;
    expect(selection.from).toBe(field.range.start);
    expect(selection.to).toBe(field.range.end);
  });

  it("atualiza o documento quando o texto externo muda", () => {
    const { rerender } = render(
      <EditorPane
        text={text}
        selection={null}
        onChange={() => {}}
        onSelect={() => {}}
      />,
    );

    const nextText = "entidade Novo { id inteiro }";
    rerender(
      <EditorPane
        text={nextText}
        selection={null}
        onChange={() => {}}
        onSelect={() => {}}
      />,
    );

    expect(findEditorView().state.doc.toString()).toBe(nextText);
  });
});
