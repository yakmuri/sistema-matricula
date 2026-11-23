import { Classificacao, classificar, EstruturaDoCurso } from './classificacao';
import { TipoDisciplina } from './estrutura-curricular.entity';

describe('classificar', () => {
  const cc: EstruturaDoCurso = new Map([
    ['IF670', TipoDisciplina.OBRIGATORIA],
    ['IF673', TipoDisciplina.ELETIVA_PERFIL],
  ]);
  const si: EstruturaDoCurso = new Map([
    ['IF670', TipoDisciplina.ELETIVA_PERFIL],
    ['IF673', TipoDisciplina.OBRIGATORIA],
  ]);

  it('a mesma disciplina é classificada de acordo com o curso do aluno', () => {
    expect(classificar('IF670', cc)).toBe(Classificacao.OBRIGATORIA);
    expect(classificar('IF670', si)).toBe(Classificacao.ELETIVA_PERFIL);
    expect(classificar('IF673', cc)).toBe(Classificacao.ELETIVA_PERFIL);
    expect(classificar('IF673', si)).toBe(Classificacao.OBRIGATORIA);
  });

  it('disciplina fora da estrutura do curso é eletiva livre', () => {
    expect(classificar('ART101', cc)).toBe(Classificacao.ELETIVA_LIVRE);
  });
});