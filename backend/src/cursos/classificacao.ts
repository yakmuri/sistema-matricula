import { TipoDisciplina } from './estrutura-curricular.entity';

export enum Classificacao {
  OBRIGATORIA = 'OBRIGATORIA',
  ELETIVA_PERFIL = 'ELETIVA_PERFIL',
  ELETIVA_LIVRE = 'ELETIVA_LIVRE',
}

// disciplinaId -> tipo na estrutura do curso do aluno
export type EstruturaDoCurso = Map<string, TipoDisciplina>;

export function classificar(disciplinaId: string, estrutura: EstruturaDoCurso): Classificacao {
  switch (estrutura.get(disciplinaId)) {
    case TipoDisciplina.OBRIGATORIA:
      return Classificacao.OBRIGATORIA;
    case TipoDisciplina.ELETIVA_PERFIL:
      return Classificacao.ELETIVA_PERFIL;
    default:
      return Classificacao.ELETIVA_LIVRE; // fora da estrutura do curso
  }
}