import { request } from './http';
import type { Paginado, ParamsLista } from './types';

export interface Turma {
  id: string;
  vagas: number;
  ocupadas: number;
  disponiveis: number;
  disciplina: { id: string; codigo: string; nome: string; cargaHoraria: number };
  professor: { id: string; nome: string };
}

export interface TurmaInput {
  disciplinaId: string;
  professorId: string;
  vagas: number;
}

export const listarTurmas = (p: ParamsLista) =>
  request<Paginado<Turma>>('/turmas', {
    query: { page: p.page, pageSize: p.pageSize, q: p.q },
  });

export const criarTurma = (dados: TurmaInput) =>
  request<Turma>('/turmas', { method: 'POST', body: dados });

export const atualizarVagas = (id: string, vagas: number) =>
  request<Turma>(`/turmas/${id}`, { method: 'PATCH', body: { vagas } });
