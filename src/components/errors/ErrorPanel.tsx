import type { Diagnostic } from "../../dsl/types";

type ErrorPanelProps = {
  diagnostics: Diagnostic[];
  onNavigate: (diagnostic: Diagnostic) => void;
};

export function ErrorPanel({ diagnostics, onNavigate }: ErrorPanelProps) {
  if (diagnostics.length === 0) {
    return (
      <div className="error-empty" role="status">
        <span className="error-empty-mark" aria-hidden="true">
          ✓
        </span>
        <p>Nenhum erro encontrado.</p>
      </div>
    );
  }

  return (
    <ul className="error-list" aria-label="Lista de erros">
      {diagnostics.map((diagnostic) => (
        <li key={diagnostic.id}>
          <button
            type="button"
            className={`error-item error-${diagnostic.severity}`}
            onClick={() => onNavigate(diagnostic)}
          >
            <span className="error-message">{diagnostic.message}</span>
            <span className="error-location">
              Linha {diagnostic.line}, coluna {diagnostic.column}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
