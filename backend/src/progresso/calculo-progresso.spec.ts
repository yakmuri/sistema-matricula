import { EstruturaDoCurso } from '../cursos/classificacao';
import { TipoDisciplina } from '../cursos/estrutura-curricular.entity';
import { calcularProgresso, DisciplinaCursada } from './calculo-progresso';

const d = (disciplinaId: string, cargaHoraria: number): DisciplinaCursada => ({
  disciplinaId,
  cargaHoraria,
});

describe('calcularProgresso', () => {
  const estrutura: EstruturaDoCurso = new Map([
    ['OB1', TipoDisciplina.OBRIGATORIA],
    ['OB2', TipoDisciplina.OBRIGATORIA],
    ['PF1', TipoDisciplina.ELETIVA_PERFIL],
    ['PF2', TipoDisciplina.ELETIVA_PERFIL],
  ]);
  const exigencias = { chObrigatoria: 120, chPerfil: 60, chLivre: 30 };

  it('soma cada grupo e calcula o que falta', () => {
    const p = calcularProgresso({
      exigencias,
      estrutura,
      aprovadas: [d('OB1', 60), d('PF1', 30), d('LV1', 15)],
      emCurso: [],
    });
    expect(p.obrigatorias).toMatchObject({ integralizada: 60, falta: 60, percentual: 50 });
    expect(p.perfil).toMatchObject({ integralizada: 30, falta: 30, percentual: 50 });
    expect(p.livres).toMatchObject({ integralizada: 15, falta: 15, percentual: 50 });
    expect(p.faltaTotal).toBe(105);
    expect(p.concluido).toBe(false);
  });

  it('regra 11: excesso de perfil conta como livre', () => {
    const p = calcularProgresso({
      exigencias,
      estrutura,
      aprovadas: [d('PF1', 60), d('PF2', 45), d('LV1', 15)],
      emCurso: [],
    });
    expect(p.perfil.integralizada).toBe(60);
    expect(p.livres.integralizada).toBe(15 + 45);
  });

  it('regra 13: percentual não passa de 100 e falta não fica negativa', () => {
    const p = calcularProgresso({
      exigencias,
      estrutura,
      aprovadas: [d('OB1', 60), d('OB2', 60), d('LV1', 60), d('LV2', 60)],
      emCurso: [],
    });
    expect(p.obrigatorias).toMatchObject({ falta: 0, percentual: 100 });
    expect(p.livres).toMatchObject({ integralizada: 120, falta: 0, percentual: 100 });
  });

  it('percentual só chega a 100 quando o grupo está completo', () => {
    const p = calcularProgresso({
      exigencias: { chObrigatoria: 1005, chPerfil: 0, chLivre: 0 },
      estrutura,
      aprovadas: [d('OB1', 1000)],
      emCurso: [],
    });
    expect(p.obrigatorias.percentual).toBeLessThan(100);
  });

  it('regra 12: CH em curso aparece separada e não entra na integralizada', () => {
    const p = calcularProgresso({
      exigencias,
      estrutura,
      aprovadas: [d('OB1', 60)],
      emCurso: [d('OB2', 60), d('LV1', 30)],
    });
    expect(p.obrigatorias).toMatchObject({ integralizada: 60, emCurso: 60, falta: 60 });
    expect(p.livres).toMatchObject({ integralizada: 0, emCurso: 30, falta: 30 });
  });

  it('disciplina repetida no histórico conta uma única vez', () => {
    const p = calcularProgresso({
      exigencias,
      estrutura,
      aprovadas: [d('OB1', 60), d('OB1', 60)],
      emCurso: [],
    });
    expect(p.obrigatorias.integralizada).toBe(60);
  });

  it('marca como concluído quando nada falta', () => {
    const p = calcularProgresso({
      exigencias,
      estrutura,
      aprovadas: [d('OB1', 60), d('OB2', 60), d('PF1', 60), d('LV1', 30)],
      emCurso: [],
    });
    expect(p.faltaTotal).toBe(0);
    expect(p.concluido).toBe(true);
  });
});
