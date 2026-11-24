import { request } from './http';

export interface GrupoProgresso {
  exigida: number;
  integralizada: number;
  emCurso: number;
  falta: number;
  percentual: number;
}

export interface Progresso {
  aluno: { id: string; nome: string };
  curso: { id: string; nome: string };
  obrigatorias: GrupoProgresso;
  perfil: GrupoProgresso;
  livres: GrupoProgresso;
  faltaTotal: number;
  concluido: boolean;
}

export const obterProgresso = () => request<Progresso>('/progresso');