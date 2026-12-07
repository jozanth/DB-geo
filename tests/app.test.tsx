import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../src/app/App";

describe("App", () => {
  it("renderiza o esqueleto do laboratório", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "db-geo" })).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Editor de schema" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Canvas do modelo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("complementary", { name: "Painel de erros" }),
    ).toBeInTheDocument();
  });
});
