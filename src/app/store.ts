import { create } from "zustand";
import { analyze } from "../dsl/analyze";
import type {
  Diagnostic,
  Position,
  Positions,
  SchemaModel,
  Selection,
  UnparsedBlock,
  View,
} from "../dsl/types";
import { BIBLIOTECA_EXAMPLE } from "../examples/biblioteca";

export const STORAGE_KEY = "db-geo:v1";
export const ANALYSIS_DELAY = 250;
export const PERSIST_DELAY = 500;

type PersistedState = {
  version: 1;
  text: string;
  view: View;
};

export type PersistedLoadResult = {
  text: string;
  view: View;
  notice: string | null;
};

export type LabState = {
  text: string;
  model: SchemaModel;
  diagnostics: Diagnostic[];
  unparsed: UnparsedBlock[];
  view: View;
  selection: Selection | null;
  positions: Positions;
  notice: string | null;
  layoutToken: number;
  setText: (text: string) => void;
  analyzeNow: () => void;
  setView: (view: View) => void;
  select: (selection: Selection | null) => void;
  setPositions: (
    view: View,
    positions: Record<string, Position>,
  ) => void;
  moveNode: (id: string, position: Position) => void;
  reorganize: () => void;
  loadExample: () => void;
  dismissNotice: () => void;
  setNotice: (notice: string | null) => void;
};

export type CreateLabStoreOptions = {
  storage?: Storage | null;
  persist?: boolean;
  text?: string;
  view?: View;
  debounce?: boolean;
};

function safeLocalStorage(): Storage | null {
  try {
    if (typeof window === "undefined") {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

function isView(value: unknown): value is View {
  return value === "conceptual" || value === "logical";
}

export function parsePersistedState(raw: string | null): PersistedLoadResult {
  if (!raw) {
    return {
      text: BIBLIOTECA_EXAMPLE,
      view: "conceptual",
      notice: null,
    };
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (
      typeof parsed === "object" &&
      parsed !== null &&
      (parsed as { version?: unknown }).version === 1 &&
      typeof (parsed as { text?: unknown }).text === "string" &&
      isView((parsed as { view?: unknown }).view)
    ) {
      const state = parsed as PersistedState;
      return {
        text: state.text,
        view: state.view,
        notice: null,
      };
    }
  } catch {
    // Cai no fallback abaixo.
  }

  return {
    text: BIBLIOTECA_EXAMPLE,
    view: "conceptual",
    notice:
      "Não foi possível restaurar o conteúdo salvo. O exemplo da biblioteca foi carregado.",
  };
}

export function loadPersistedState(
  storage: Storage | null = safeLocalStorage(),
): PersistedLoadResult {
  if (!storage) {
    return {
      ...parsePersistedState(null),
      notice:
        "O armazenamento local não está disponível. O texto não será salvo neste navegador.",
    };
  }

  try {
    return parsePersistedState(storage.getItem(STORAGE_KEY));
  } catch {
    return parsePersistedState("corrompido");
  }
}

export function savePersistedState(
  storage: Storage | null,
  text: string,
  view: View,
): boolean {
  if (!storage) {
    return false;
  }

  const state: PersistedState = { version: 1, text, view };

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function initialResult(options: CreateLabStoreOptions): PersistedLoadResult {
  if (options.text !== undefined) {
    return {
      text: options.text,
      view: options.view ?? "conceptual",
      notice: null,
    };
  }

  const storage =
    options.storage === undefined ? safeLocalStorage() : options.storage;
  return loadPersistedState(storage);
}

export function createLabStore(options: CreateLabStoreOptions = {}) {
  const result = initialResult(options);
  const model = analyze(result.text);
  const storage =
    options.storage === undefined ? safeLocalStorage() : options.storage;
  const persist = options.persist ?? true;
  const useDebounce = options.debounce ?? true;

  let analysisTimer: ReturnType<typeof setTimeout> | null = null;
  let persistTimer: ReturnType<typeof setTimeout> | null = null;

  const store = create<LabState>()((set, get) => {
    const applyModel = (text: string): void => {
      const next = analyze(text);
      set({
        model: next,
        diagnostics: next.diagnostics,
        unparsed: next.unparsed,
      });
    };

    return {
      text: result.text,
      model,
      diagnostics: model.diagnostics,
      unparsed: model.unparsed,
      view: result.view,
      selection: null,
      positions: { conceptual: {}, logical: {} },
      notice: result.notice,
      layoutToken: 0,

      setText: (text) => {
        if (text === get().text) {
          return;
        }

        set({ text });

        if (analysisTimer) {
          clearTimeout(analysisTimer);
        }

        if (!useDebounce) {
          applyModel(text);
          return;
        }

        analysisTimer = setTimeout(() => {
          applyModel(get().text);
        }, ANALYSIS_DELAY);
      },

      analyzeNow: () => {
        if (analysisTimer) {
          clearTimeout(analysisTimer);
          analysisTimer = null;
        }
        applyModel(get().text);
      },

      setView: (view) => {
        set({ view });
      },

      select: (selection) => {
        set({ selection });
      },

      setPositions: (view, positions) => {
        set((state) => ({
          positions: {
            ...state.positions,
            [view]: { ...positions },
          },
        }));
      },

      moveNode: (id, position) => {
        set((state) => ({
          positions: {
            ...state.positions,
            [state.view]: {
              ...state.positions[state.view],
              [id]: position,
            },
          },
        }));
      },

      reorganize: () => {
        set((state) => ({
          positions: {
            ...state.positions,
            [state.view]: {},
          },
          layoutToken: state.layoutToken + 1,
        }));
      },

      loadExample: () => {
        if (analysisTimer) {
          clearTimeout(analysisTimer);
          analysisTimer = null;
        }

        const example = analyze(BIBLIOTECA_EXAMPLE);
        set({
          text: BIBLIOTECA_EXAMPLE,
          model: example,
          diagnostics: example.diagnostics,
          unparsed: example.unparsed,
          selection: null,
          positions: { conceptual: {}, logical: {} },
          notice: null,
          layoutToken: get().layoutToken + 1,
        });
      },

      dismissNotice: () => {
        set({ notice: null });
      },

      setNotice: (notice) => {
        set({ notice });
      },
    };
  });

  if (persist) {
    store.subscribe((state, previous) => {
      if (state.text === previous.text && state.view === previous.view) {
        return;
      }

      if (persistTimer) {
        clearTimeout(persistTimer);
      }

      persistTimer = setTimeout(
        () => {
          const saved = savePersistedState(
            storage,
            store.getState().text,
            store.getState().view,
          );

          if (!saved) {
            store.getState().setNotice(
              "Não foi possível salvar o conteúdo no navegador.",
            );
          }
        },
        useDebounce ? PERSIST_DELAY : 0,
      );
    });
  }

  return store;
}

export const useLabStore = createLabStore();
