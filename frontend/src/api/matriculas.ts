import { request } from './http';
import type { Classificacao } from './ofertas';

export interface Matricula {
  id: string;
  situacao: 'ATIVA' | 'CANCELADA';
  criadaEm: string;
  turmaId: string;
  classificacao: Classificacao;
  disciplina: { id: string; codigo: string; nome: string; cargaHoraria: number };
  professor: { id: string; nome: string };
}

export const listarMatriculas = () => request<{ data: Matricula[] }>('/matriculas');

export const matricularEm = (turmaId: string) =>
  request<Matricula>('/matriculas', { method: 'POST', body: { turmaId } });

export const cancelarMatricula = (id: string) =>
  request<void>(`/matriculas/${id}`, { method: 'DELETE' });