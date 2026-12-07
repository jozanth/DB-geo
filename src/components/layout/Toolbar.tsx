import { useState } from "react";
import type { View } from "../../dsl/types";

type ExampleDialogProps = {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ExampleDialog({
  open,
  onCancel,
  onConfirm,
}: ExampleDialogProps) {
  if (!open) {
    return null;
  }

  return (
    <dialog
      open
      className="dialog"
      aria-labelledby="example-dialog-title"
      aria-describedby="example-dialog-description"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <h2 id="example-dialog-title">Carregar o exemplo da biblioteca?</h2>
      <p id="example-dialog-description">
        O texto atual do editor será substituído pelo exemplo. Esta ação não
        pode ser desfeita.
      </p>
      <div className="dialog-actions">
        <button type="button" className="button secondary" onClick={onCancel} autoFocus>
          Cancelar
        </button>
        <button type="button" className="button primary" onClick={onConfirm}>
          Substituir texto
        </button>
      </div>
    </dialog>
  );
}

type ToolbarProps = {
  view: View;
  hasText: boolean;
  onViewChange: (view: View) => void;
  onReorganize: () => void;
  onLoadExample: () => void;
};

export function Toolbar({
  view,
  hasText,
  onViewChange,
  onReorganize,
  onLoadExample,
}: ToolbarProps) {
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleExampleClick = () => {
    if (hasText) {
      setDialogOpen(true);
      return;
    }

    onLoadExample();
  };

  return (
    <>
      <div className="toolbar-actions">
        <div className="view-toggle" role="group" aria-label="Vista do modelo">
          <button
            type="button"
            className={`toggle-button ${view === "conceptual" ? "active" : ""}`}
            aria-pressed={view === "conceptual"}
            onClick={() => onViewChange("conceptual")}
          >
            Conceitual
          </button>
          <button
            type="button"
            className={`toggle-button ${view === "logical" ? "active" : ""}`}
            aria-pressed={view === "logical"}
            onClick={() => onViewChange("logical")}
          >
            Lógico
          </button>
        </div>

        <button type="button" className="button secondary" onClick={onReorganize}>
          Reorganizar
        </button>
        <button type="button" className="button secondary" onClick={handleExampleClick}>
          Carregar exemplo
        </button>
      </div>

      <ExampleDialog
        open={dialogOpen}
        onCancel={() => setDialogOpen(false)}
        onConfirm={() => {
          setDialogOpen(false);
          onLoadExample();
        }}
      />
    </>
  );
}
