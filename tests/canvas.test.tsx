import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useLabStore } from "../src/app/store";
import { CanvasPane } from "../src/components/canvas/CanvasPane";
import { analyze } from "../src/dsl/analyze";

function setSchema(text: string, view: "conceptual" | "logical" = "conceptual") {
  const model = analyze(text);
  useLabStore.setState({
    text,
    model,
    diagnostics: model.diagnostics,
    unparsed: model.unparsed,
    view,
    selection: null,
    positions: { conceptual: {}, logical: {} },
    layoutToken: useLabStore.getState().layoutToken + 1,
  });
}

beforeEach(() => {
  setSchema("");
});

describe("CanvasPane", () => {
  it("renderiza entidades e relações conceituais", async () => {
    setSchema(`
      entidade Cliente { id inteiro chave }
      entidade Pedido {
        id inteiro chave
        cliente_id referencia Cliente
      }
    `);

    render(<CanvasPane />);

    expect(await screen.findByText("Cliente")).toBeInTheDocument();
    expect(screen.getByText("Pedido")).toBeInTheDocument();
    expect(screen.getAllByText("cliente_id").length).toBeGreaterThan(0);
  });

  it("mostra a tabela de junção na vista lógica", async () => {
    setSchema(`
      entidade Livro { id inteiro chave }
      entidade Categoria { id inteiro chave }
      relacao Livro N:N Categoria
    `);

    render(<CanvasPane />);
    expect(await screen.findByText("Livro")).toBeInTheDocument();
    expect(screen.queryByText("livro_categoria")).not.toBeInTheDocument();

    useLabStore.getState().setView("logical");

    expect(await screen.findByText("livro_categoria")).toBeInTheDocument();
    expect(screen.getByText("gerada")).toBeInTheDocument();
  });

  it("mostra o estado vazio com instruções", () => {
    render(<CanvasPane />);

    expect(screen.getByText("Comece pelo editor")).toBeInTheDocument();
  });

  it("mostra blocos vermelhos para trechos não interpretados", async () => {
    setSchema("texto solto\nentidade A { id inteiro }");
    render(<CanvasPane />);

    expect(await screen.findByText("texto solto")).toBeInTheDocument();
    expect(screen.getByText("linha 1")).toBeInTheDocument();

    setSchema("entidade A { id inteiro }");

    await waitFor(() => {
      expect(screen.queryByText("texto solto")).not.toBeInTheDocument();
    });
  });

  it("seleciona a entidade ao clicar no nó e destaca a forma", async () => {
    const text = "entidade Cliente { id inteiro chave }";
    setSchema(text);
    render(<CanvasPane />);

    await screen.findByText("Cliente");
    const node = document.querySelector(
      '.react-flow__node[data-id="entity:Cliente"]',
    );

    expect(node).not.toBeNull();
    fireEvent.click(node as Element);

    await waitFor(() => {
      expect(useLabStore.getState().selection).toMatchObject({
        kind: "entity",
        id: "entity:Cliente",
      });
    });

    expect(
      document.querySelector(".entity-node.is-highlighted"),
    ).not.toBeNull();
  });

  it("mantém o destaque da entidade ao alternar para a vista lógica", async () => {
    const text = "entidade Cliente { id inteiro chave }";
    setSchema(text);
    render(<CanvasPane />);

    await screen.findByText("Cliente");
    fireEvent.click(
      document.querySelector(
        '.react-flow__node[data-id="entity:Cliente"]',
      ) as Element,
    );

    await waitFor(() => {
      expect(useLabStore.getState().selection?.id).toBe("entity:Cliente");
    });

    act(() => {
      useLabStore.getState().setView("logical");
    });

    await waitFor(() => {
      expect(
        document.querySelector(
          '.react-flow__node[data-id="entity:Cliente"] .table-node.is-highlighted',
        ),
      ).not.toBeNull();
    });
  });
});
