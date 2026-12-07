import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ErrorPanel } from "../src/components/errors/ErrorPanel";
import type { Diagnostic } from "../src/dsl/types";

const diagnostics: Diagnostic[] = [
  {
    id: "unknown-reference:1:2",
    severity: "error",
    code: "unknown-reference",
    message: "Entidade Fantasma não encontrada.",
    range: { start: 1, end: 2 },
    line: 2,
    column: 4,
  },
  {
    id: "unexpected-unica:3:4",
    severity: "warning",
    code: "unexpected-unica",
    message: "unica só é válida depois de referencia.",
    range: { start: 3, end: 4 },
    line: 3,
    column: 1,
  },
];

describe("ErrorPanel", () => {
  it("mostra o estado sem erros", () => {
    render(<ErrorPanel diagnostics={[]} onNavigate={() => {}} />);

    expect(screen.getByText("Nenhum erro encontrado.")).toBeInTheDocument();
  });

  it("lista mensagens e localização", () => {
    render(<ErrorPanel diagnostics={diagnostics} onNavigate={() => {}} />);

    expect(screen.getByText("Entidade Fantasma não encontrada.")).toBeInTheDocument();
    expect(screen.getByText("Linha 2, coluna 4")).toBeInTheDocument();
    expect(screen.getByText("Linha 3, coluna 1")).toBeInTheDocument();
  });

  it("navega ao clicar em um erro", async () => {
    const onNavigate = vi.fn();
    render(<ErrorPanel diagnostics={diagnostics} onNavigate={onNavigate} />);

    await userEvent.click(screen.getByText("Entidade Fantasma não encontrada."));

    expect(onNavigate).toHaveBeenCalledWith(diagnostics[0]);
  });

  it("navega pelo teclado", async () => {
    const onNavigate = vi.fn();
    render(<ErrorPanel diagnostics={diagnostics} onNavigate={onNavigate} />);

    await userEvent.tab();
    expect(
      screen.getByRole("button", {
        name: /Entidade Fantasma não encontrada/,
      }),
    ).toHaveFocus();

    await userEvent.keyboard("{Enter}");

    expect(onNavigate).toHaveBeenCalledWith(diagnostics[0]);
  });
});
