import { request } from './http';
import type { Paginado, ParamsLista } from './types';

export type Classificacao = 'OBRIGATORIA' | 'ELETIVA_PERFIL' | 'ELETIVA_LIVRE';

export type MotivoBloqueio =
  | 'JA_APROVADO'
  | 'MATRICULA_DUPLICADA'
  | 'PREREQUISITO_PENDENTE'
  | 'TURMA_LOTADA';

export interface Oferta {
  id: string;
  vagas: number;
  disponiveis: number;
  disciplina: { id: string; codigo: string; nome: string; cargaHoraria: number };
  professor: { id: string; nome: string };
  classificacao: Classificacao;
  prerequisitos: { id: string; codigo: string; nome: string; cumprido: boolean }[];
  podeMatricular: boolean;
  motivoBloqueio: MotivoBloqueio | null;
}

export const listarOfertas = (p: ParamsLista) =>
  request<Paginado<Oferta>>('/ofertas', {
    query: { page: p.page, pageSize: p.pageSize, q: p.q },
  });