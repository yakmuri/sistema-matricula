export function Placeholder({ titulo }: { titulo: string }) {
  return (
    <section>
      <h2 className="titulo-pagina">{titulo}</h2>
      <p>Em construção.</p>
    </section>
  );
}