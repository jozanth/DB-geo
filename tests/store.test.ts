import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ANALYSIS_DELAY,
  PERSIST_DELAY,
  STORAGE_KEY,
  createLabStore,
  loadPersistedState,
} from "../src/app/store";
import { BIBLIOTECA_EXAMPLE } from "../src/examples/biblioteca";

class MemoryStorage implements Storage {
  private readonly data = new Map<string, string>();

  get length(): number {
    return this.data.size;
  }

  clear(): void {
    this.data.clear();
  }

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("store", () => {
  it("atualiza o texto imediatamente e analisa após o debounce", () => {
    const store = createLabStore({
      persist: false,
      text: "",
      storage: null,
    });

    store.getState().setText("entidade A { id inteiro chave }");

    expect(store.getState().text).toBe("entidade A { id inteiro chave }");
    expect(store.getState().model.entities).toHaveLength(0);

    vi.advanceTimersByTime(ANALYSIS_DELAY - 1);
    expect(store.getState().model.entities).toHaveLength(0);

    vi.advanceTimersByTime(1);
    expect(store.getState().model.entities).toHaveLength(1);
  });

  it("analisa imediatamente com analyzeNow", () => {
    const store = createLabStore({ persist: false, text: "", storage: null });
    store.getState().setText("entidade A { id inteiro }");
    store.getState().analyzeNow();

    expect(store.getState().model.entities).toHaveLength(1);
  });

  it("persiste texto e vista após o debounce", () => {
    const storage = new MemoryStorage();
    const store = createLabStore({ storage, text: "" });

    store.getState().setText("entidade A { id inteiro }");
    store.getState().setView("logical");

    expect(storage.getItem(STORAGE_KEY)).toBeNull();

    vi.advanceTimersByTime(PERSIST_DELAY);

    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? "{}")).toEqual({
      version: 1,
      text: "entidade A { id inteiro }",
      view: "logical",
    });
  });

  it("restaura texto e vista persistidos", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        text: "entidade Salva { id inteiro }",
        view: "logical",
      }),
    );

    const store = createLabStore({ storage });

    expect(store.getState().text).toBe("entidade Salva { id inteiro }");
    expect(store.getState().view).toBe("logical");
    expect(store.getState().model.entities[0]?.name).toBe("Salva");
    expect(store.getState().notice).toBeNull();
  });

  it("cai para o exemplo e avisa quando os dados estão corrompidos", () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, "{corrompido");

    const store = createLabStore({ storage });

    expect(store.getState().text).toBe(BIBLIOTECA_EXAMPLE);
    expect(store.getState().notice).toMatch(/não foi possível restaurar/i);
  });

  it("rejeita versão incompatível e vista inválida", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 2, text: "entidade A { id inteiro }", view: "x" }),
    );

    const result = loadPersistedState(storage);

    expect(result.text).toBe(BIBLIOTECA_EXAMPLE);
    expect(result.notice).not.toBeNull();
  });

  it("usa o exemplo no primeiro acesso sem aviso", () => {
    const result = loadPersistedState(new MemoryStorage());

    expect(result).toEqual({
      text: BIBLIOTECA_EXAMPLE,
      view: "conceptual",
      notice: null,
    });
  });

  it("avisa quando o armazenamento local não está disponível", () => {
    const result = loadPersistedState(null);

    expect(result.text).toBe(BIBLIOTECA_EXAMPLE);
    expect(result.notice).toMatch(/armazenamento local não está disponível/i);
  });

  it("carrega o exemplo substituindo texto, seleção e posições", () => {
    const store = createLabStore({ persist: false, text: "entidade A { id inteiro }" });
    store.getState().setView("logical");
    store.getState().setPositions("logical", { a: { x: 1, y: 2 } });
    store.getState().select({
      kind: "entity",
      id: "entity:A",
      range: { start: 0, end: 10 },
    });

    store.getState().loadExample();

    expect(store.getState().text).toBe(BIBLIOTECA_EXAMPLE);
    expect(store.getState().selection).toBeNull();
    expect(store.getState().positions).toEqual({
      conceptual: {},
      logical: {},
    });
    expect(store.getState().model.entities.map((entity) => entity.name)).toContain(
      "Livro",
    );
  });

  it("move nós apenas na vista atual", () => {
    const store = createLabStore({ persist: false, text: "" });

    store.getState().moveNode("entity:A", { x: 10, y: 20 });
    store.getState().setView("logical");
    store.getState().moveNode("entity:B", { x: 30, y: 40 });

    expect(store.getState().positions).toEqual({
      conceptual: { "entity:A": { x: 10, y: 20 } },
      logical: { "entity:B": { x: 30, y: 40 } },
    });
  });

  it("reorganizar descarta as posições da vista atual", () => {
    const store = createLabStore({ persist: false, text: "" });
    store.getState().setPositions("conceptual", { a: { x: 1, y: 2 } });
    store.getState().setPositions("logical", { b: { x: 3, y: 4 } });
    const token = store.getState().layoutToken;

    store.getState().reorganize();

    expect(store.getState().positions.conceptual).toEqual({});
    expect(store.getState().positions.logical).toEqual({ b: { x: 3, y: 4 } });
    expect(store.getState().layoutToken).toBe(token + 1);
  });

  it("permite dispensar o aviso", () => {
    const store = createLabStore({ persist: false, text: "" });
    store.getState().setNotice("aviso");

    store.getState().dismissNotice();

    expect(store.getState().notice).toBeNull();
  });
});
