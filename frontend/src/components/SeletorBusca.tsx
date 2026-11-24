import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import type { Paginado } from '../api/types';
import { useDebounce } from '../hooks/useDebounce';

interface Props<T extends { id: string }> {
  rotulo: string;
  chaveConsulta: string;
  buscar: (q: string) => Promise<Paginado<T>>;
  rotuloItem: (item: T) => string;
  selecionados: T[];
  aoMudar: (itens: T[]) => void;
  max?: number; // 1 = escolha única
  excluirIds?: string[];
}

// Seleção com busca no servidor: escala para qualquer quantidade de registros.
export function SeletorBusca<T extends { id: string }>({
  rotulo,
  chaveConsulta,
  buscar,
  rotuloItem,
  selecionados,
  aoMudar,
  max,
  excluirIds = [],
}: Props<T>) {
  const nome = useId();
  const [texto, setTexto] = useState('');
  const q = useDebounce(texto.trim(), 300);
  const unico = max === 1;

  const consulta = useQuery({
    queryKey: [chaveConsulta, 'busca', q],
    queryFn: () => buscar(q),
    placeholderData: keepPreviousData,
  });

  const ids = new Set(selecionados.map((s) => s.id));
  const itens = (consulta.data?.data ?? []).filter((i) => !excluirIds.includes(i.id));

  function alternar(item: T) {
    if (ids.has(item.id)) aoMudar(selecionados.filter((s) => s.id !== item.id));
    else if (unico) aoMudar([item]);
    else aoMudar([...selecionados, item]);
  }

  return (
    <fieldset className="seletor">
      <legend>{rotulo}</legend>

      {selecionados.length > 0 && (
        <div className="chips">
          {selecionados.map((s) => (
            <span key={s.id} className="chip">
              {rotuloItem(s)}
              <button
                type="button"
                aria-label={`Remover ${rotuloItem(s)}`}
                onClick={() => aoMudar(selecionados.filter((x) => x.id !== s.id))}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <input
        type="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={`Buscar ${rotulo.toLowerCase()}...`}
        aria-label={`Buscar ${rotulo.toLowerCase()}`}
      />

      {consulta.isPending ? (
        <p className="dica">Carregando...</p>
      ) : consulta.isError ? (
        <p className="dica">
          Não foi possível carregar.{' '}
          <button type="button" className="link" onClick={() => consulta.refetch()}>
            Tentar novamente
          </button>
        </p>
      ) : itens.length === 0 ? (
        <p className="dica">Nenhum resultado.</p>
      ) : (
        <ul className="seletor__lista">
          {itens.map((item) => (
            <li key={item.id}>
              <label>
                <input
                  type={unico ? 'radio' : 'checkbox'}
                  name={nome}
                  checked={ids.has(item.id)}
                  onChange={() => alternar(item)}
                />
                <span>{rotuloItem(item)}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}