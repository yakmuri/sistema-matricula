import type { Paginado } from '../api/types';

interface Props {
  meta: Paginado<unknown>['meta'];
  aoMudar: (pagina: number) => void;
}

export function Paginacao({ meta, aoMudar }: Props) {
  const { page, totalPages, total } = meta;
  return (
    <nav className="paginacao" aria-label="Paginação">
      <span>
        {total} {total === 1 ? 'registro' : 'registros'}
      </span>
      {totalPages > 1 && (
        <div className="paginacao__botoes">
          <button type="button" className="btn btn--secundario btn--pequeno" disabled={page <= 1} onClick={() => aoMudar(page - 1)}>
            Anterior
          </button>
          <span>
            Página {page} de {totalPages}
          </span>
          <button type="button" className="btn btn--secundario btn--pequeno" disabled={page >= totalPages} onClick={() => aoMudar(page + 1)}>
            Próxima
          </button>
        </div>
      )}
    </nav>
  );
}