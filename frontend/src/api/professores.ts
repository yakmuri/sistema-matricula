import { request } from './http';
import type { Paginado, ParamsLista } from './types';

export interface Professor {
  id: string;
  nome: string;
  email: string;
}

export const listarProfessores = (p: ParamsLista) =>
  request<Paginado<Professor>>('/professores', {
    query: { page: p.page, pageSize: p.pageSize, q: p.q },
  });

export const criarProfessor = (dados: { nome: string; email: string }) =>
  request<Professor>('/professores', { method: 'POST', body: dados });