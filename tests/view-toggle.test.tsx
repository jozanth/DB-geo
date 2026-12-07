import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useLabStore } from "../src/app/store";
import { Toolbar } from "../src/components/layout/Toolbar";
import { analyze } from "../src/dsl/analyze";

function Harness() {
  const view = useLabStore((state) => state.view);
  const setView = useLabStore((state) => state.setView);

  return (
    <Toolbar
      view={view}
      hasText={false}
      onViewChange={setView}
      onReorganize={() => {}}
      onLoadExample={() => {}}
    />
  );
}

beforeEach(() => {
  const text = "entidade A { id inteiro chave }";
  const model = analyze(text);
  useLabStore.setState({
    text,
    model,
    diagnostics: model.diagnostics,
    unparsed: model.unparsed,
    view: "conceptual",
    selection: {
      kind: "entity",
      id: "entity:A",
      range: { start: 0, end: 10 },
    },
  });
});

describe("alternância de vistas", () => {
  it("preserva modelo e seleção ao trocar de vista", async () => {
    render(<Harness />);
    const modelBefore = useLabStore.getState().model;

    await userEvent.click(screen.getByRole("button", { name: "Lógico" }));

    expect(useLabStore.getState().view).toBe("logical");
    expect(useLabStore.getState().model).toBe(modelBefore);
    expect(useLabStore.getState().selection).not.toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Conceitual" }));

    expect(useLabStore.getState().view).toBe("conceptual");
    expect(useLabStore.getState().selection).not.toBeNull();
  });
});
