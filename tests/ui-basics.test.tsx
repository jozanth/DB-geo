import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EmptyState } from "../src/components/layout/EmptyState";
import { Toolbar } from "../src/components/layout/Toolbar";

describe("EmptyState", () => {
  it("mostra instruções para começar", () => {
    render(<EmptyState />);

    expect(
      screen.getByText("Comece pelo editor"),
    ).toBeInTheDocument();
    expect(screen.getByText(/entidade Cliente/)).toBeInTheDocument();
  });
});

describe("Toolbar", () => {
  it("carrega o exemplo direto quando o editor está vazio", async () => {
    const onLoadExample = vi.fn();
    render(
      <Toolbar
        view="conceptual"
        hasText={false}
        onViewChange={() => {}}
        onReorganize={() => {}}
        onLoadExample={onLoadExample}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Carregar exemplo" }),
    );

    expect(onLoadExample).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("pede confirmação e permite cancelar quando já há texto", async () => {
    const onLoadExample = vi.fn();
    render(
      <Toolbar
        view="conceptual"
        hasText
        onViewChange={() => {}}
        onReorganize={() => {}}
        onLoadExample={onLoadExample}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Carregar exemplo" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Carregar o exemplo da biblioteca?" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onLoadExample).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("substitui o texto ao confirmar", async () => {
    const onLoadExample = vi.fn();
    render(
      <Toolbar
        view="conceptual"
        hasText
        onViewChange={() => {}}
        onReorganize={() => {}}
        onLoadExample={onLoadExample}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Carregar exemplo" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Substituir texto" }),
    );

    expect(onLoadExample).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("fecha o diálogo com Escape sem substituir o texto", async () => {
    const onLoadExample = vi.fn();
    render(
      <Toolbar
        view="conceptual"
        hasText
        onViewChange={() => {}}
        onReorganize={() => {}}
        onLoadExample={onLoadExample}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Carregar exemplo" }),
    );
    expect(
      screen.getByRole("button", { name: "Cancelar" }),
    ).toHaveFocus();

    await userEvent.keyboard("{Escape}");

    expect(onLoadExample).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("permite confirmar pelo teclado", async () => {
    const onLoadExample = vi.fn();
    render(
      <Toolbar
        view="conceptual"
        hasText
        onViewChange={() => {}}
        onReorganize={() => {}}
        onLoadExample={onLoadExample}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Carregar exemplo" }),
    );
    await userEvent.tab();
    expect(
      screen.getByRole("button", { name: "Substituir texto" }),
    ).toHaveFocus();
    await userEvent.keyboard("{Enter}");

    expect(onLoadExample).toHaveBeenCalledTimes(1);
  });

  it("alterna a vista", async () => {
    const onViewChange = vi.fn();
    render(
      <Toolbar
        view="conceptual"
        hasText={false}
        onViewChange={onViewChange}
        onReorganize={() => {}}
        onLoadExample={() => {}}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Lógico" }));

    expect(onViewChange).toHaveBeenCalledWith("logical");
  });
});
