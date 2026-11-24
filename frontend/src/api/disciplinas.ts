import { request } from './http';
import type { Paginado, ParamsLista } from './types';

export interface DisciplinaResumo {
  id: string;
  codigo: string;
  nome: string;
}

export interface Disciplina extends DisciplinaResumo {
  cargaHoraria: number;
  prerequisitos: DisciplinaResumo[];
}

export interface DisciplinaInput {
  codigo: string;
  nome: string;
  cargaHoraria: number;
  prerequisitoIds: string[];
}

export const listarDisciplinas = (p: ParamsLista) =>
  request<Paginado<Disciplina>>('/disciplinas', {
    query: { page: p.page, pageSize: p.pageSize, q: p.q },
  });

export const criarDisciplina = (dados: DisciplinaInput) =>
  request<Disciplina>('/disciplinas', { method: 'POST', body: dados });

export const atualizarDisciplina = (id: string, dados: DisciplinaInput) =>
  request<Disciplina>(`/disciplinas/${id}`, { method: 'PATCH', body: dados });