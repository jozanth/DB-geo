export const BIBLIOTECA_EXAMPLE = `# Biblioteca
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
