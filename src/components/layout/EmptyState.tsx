export function EmptyState() {
  return (
    <div className="empty-state" role="status">
      <h3>Comece pelo editor</h3>
      <p>
        Descreva uma entidade para ver o desenho aparecer. Exemplo:
      </p>
      <pre>
        <code>{`entidade Cliente {
  id inteiro chave
  nome texto obrigatorio
}`}</code>
      </pre>
      <p className="muted">
        Use <code>referencia</code> para criar chaves estrangeiras e{" "}
        <code>relacao A N:N B</code> para relações muitos-para-muitos.
      </p>
    </div>
  );
}
