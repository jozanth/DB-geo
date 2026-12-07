import { useRef } from "react";
import { useLabStore } from "./store";
import { CanvasPane } from "../components/canvas/CanvasPane";
import { EditorPane, type EditorPaneHandle } from "../components/editor/EditorPane";
import { ErrorPanel } from "../components/errors/ErrorPanel";
import { Toolbar } from "../components/layout/Toolbar";

export function App() {
  const text = useLabStore((state) => state.text);
  const view = useLabStore((state) => state.view);
  const diagnostics = useLabStore((state) => state.diagnostics);
  const notice = useLabStore((state) => state.notice);
  const selection = useLabStore((state) => state.selection);
  const setText = useLabStore((state) => state.setText);
  const setView = useLabStore((state) => state.setView);
  const select = useLabStore((state) => state.select);
  const reorganize = useLabStore((state) => state.reorganize);
  const loadExample = useLabStore((state) => state.loadExample);
  const dismissNotice = useLabStore((state) => state.dismissNotice);
  const editorRef = useRef<EditorPaneHandle>(null);

  return (
    <div className="app-shell">
      <header className="toolbar" role="banner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            ◇
          </span>
          <div>
            <h1>db-geo</h1>
            <p className="brand-subtitle">
              laboratório de modelagem de banco de dados
            </p>
          </div>
        </div>

        <Toolbar
          view={view}
          hasText={text.trim().length > 0}
          onViewChange={setView}
          onReorganize={reorganize}
          onLoadExample={loadExample}
        />
      </header>

      {notice ? (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button
            type="button"
            className="notice-dismiss"
            aria-label="Dispensar aviso"
            onClick={dismissNotice}
          >
            ×
          </button>
        </div>
      ) : null}

      <main className="workspace">
        <section className="pane editor-pane" aria-label="Editor de schema">
          <header className="pane-header">
            <h2>Editor</h2>
            <span className="pane-hint">sintaxe em português</span>
          </header>
          <div className="editor-container">
            <EditorPane
              ref={editorRef}
              text={text}
              selection={selection}
              onChange={setText}
              onSelect={select}
            />
          </div>
        </section>

        <section className="pane canvas-pane" aria-label="Canvas do modelo">
          <header className="pane-header">
            <h2>Canvas</h2>
            <span className="pane-hint">
              {view === "conceptual" ? "vista conceitual" : "vista lógica"}
            </span>
          </header>
          <div className="canvas-container">
            <CanvasPane />
          </div>
        </section>

        <aside className="pane errors-pane" aria-label="Painel de erros">
          <header className="pane-header">
            <h2>Erros</h2>
            <span className="error-count" aria-label={`${diagnostics.length} erros`}>
              {diagnostics.length}
            </span>
          </header>
          <div className="errors-container">
            <ErrorPanel
              diagnostics={diagnostics}
              onNavigate={(diagnostic) => {
                editorRef.current?.focusRange(diagnostic.range);
              }}
            />
          </div>
        </aside>
      </main>
    </div>
  );
}
