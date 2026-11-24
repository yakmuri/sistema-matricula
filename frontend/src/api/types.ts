export type Perfil = 'SECRETARIA' | 'ALUNO';

export interface Usuario {
  id: string;
  username: string;
  perfil: Perfil;
}

export interface Paginado<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
  
}export interface ParamsLista {
  page: number;
  pageSize: number;
  q?: string;
}