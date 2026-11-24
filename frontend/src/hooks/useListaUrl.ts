import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export const TAMANHO_PAGINA = 10;

// Busca e página vivem na URL (?q=...&page=...).
export function useListaUrl() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const pagina = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

  const setBusca = useCallback(
    (texto: string) => {
      setParams(
        (atual) => {
          const prox = new URLSearchParams(atual);
          if (texto) prox.set('q', texto);
          else prox.delete('q');
          prox.delete('page');
          return prox;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const setPagina = useCallback(
    (numero: number) => {
      setParams((atual) => {
        const prox = new URLSearchParams(atual);
        if (numero > 1) prox.set('page', String(numero));
        else prox.delete('page');
        return prox;
      });
    },
    [setParams],
  );

  return { q, pagina, setBusca, setPagina };
}