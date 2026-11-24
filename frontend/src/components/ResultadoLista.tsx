import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import type { Paginado } from '../api/types';
import { Carregando, EstadoErro, EstadoVazio } from './Feedback';
import { Paginacao } from './Paginacao';

interface Props<T> {
  consulta: UseQueryResult<Paginado<T>>;
  busca: string;
  aoLimparBusca: () => void;
  aoMudarPagina: (pagina: number) => void;
  vazio: { titulo: string; descricao?: string };
  children: (itens: T[]) => ReactNode;
}

// Trata carregamento, erro, lista vazia, busca sem resultado e página inexistente.
export function ResultadoLista<T>({
  consulta,
  busca,
  aoLimparBusca,
  aoMudarPagina,
  vazio,
  children,
}: Props<T>) {
  if (consulta.isPending) return <Carregando />;
  if (consulta.isError) {
    return <EstadoErro erro={consulta.error} aoTentarNovamente={() => consulta.refetch()} />;
  }

  const { data, meta } = consulta.data;

  if (meta.total === 0) {
    return busca ? (
      <EstadoVazio
        titulo="Nenhum resultado"
        descricao={`Nada encontrado para “${busca}”.`}
        acao={
          <button type="button" className="btn btn--secundario" onClick={aoLimparBusca}>
            Limpar busca
          </button>
        }
      />
    ) : (
      <EstadoVazio titulo={vazio.titulo} descricao={vazio.descricao} />
    );
  }

  if (data.length === 0) {
    return (
      <EstadoVazio
        titulo="Esta página não existe"
        acao={
          <button type="button" className="btn btn--secundario" onClick={() => aoMudarPagina(1)}>
            Ir para a primeira página
          </button>
        }
      />
    );
  }

  return (
    <div className={consulta.isPlaceholderData ? 'lista lista--atualizando' : 'lista'} aria-busy={consulta.isPlaceholderData}>
      {children(data)}
      <Paginacao meta={meta} aoMudar={aoMudarPagina} />
    </div>
  );
}