import { describe, expect, it } from "vitest";
import { parse } from "../src/dsl/parser";

const documentedExample = `# Biblioteca
entidade Autor {
  id inteiro chave
  nome texto obrigatorio
}

entidade Livro {
  id inteiro chave
  titulo texto obrigatorio
  isbn texto unico
  autor_id referencia Autor
}

entidade Categoria {
  id inteiro chave
  nome texto unico
}

entidade Usuario {
  id inteiro chave
  nome texto obrigatorio
  email texto unico
}

entidade Emprestimo {
  id inteiro chave
  usuario_id referencia Usuario
  livro_id referencia Livro
  data_emprestimo data obrigatorio
  data_devolucao data
}

relacao Livro N:N Categoria
`;

describe("exemplos da documentação", () => {
  it("aceita o exemplo completo de docs/gramatica.md sem diagnósticos", () => {
    const model = parse(documentedExample);

    expect(model.entities.map((entity) => entity.name)).toEqual([
      "Autor",
      "Livro",
      "Categoria",
      "Usuario",
      "Emprestimo",
    ]);
    expect(model.relations).toHaveLength(1);
    expect(model.diagnostics).toEqual([]);
    expect(model.unparsed).toEqual([]);
  });
});
