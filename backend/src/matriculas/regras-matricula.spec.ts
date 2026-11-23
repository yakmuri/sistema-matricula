import { avaliarMatricula, prerequisitosPendentes } from './regras-matricula';

const livre = {
  jaAprovado: false,
  jaMatriculado: false,
  temPrerequisitoPendente: false,
  vagasDisponiveis: 10,
};

describe('avaliarMatricula', () => {
  it('permite quando nada bloqueia (inclui quem foi reprovado antes)', () => {
    expect(avaliarMatricula(livre)).toBeNull();
  });

  it('bloqueia disciplina já aprovada', () => {
    expect(avaliarMatricula({ ...livre, jaAprovado: true })).toBe('JA_APROVADO');
  });

  it('bloqueia matrícula ativa na mesma disciplina', () => {
    expect(avaliarMatricula({ ...livre, jaMatriculado: true })).toBe('MATRICULA_DUPLICADA');
  });

  it('bloqueia com pré-requisito pendente', () => {
    expect(avaliarMatricula({ ...livre, temPrerequisitoPendente: true })).toBe(
      'PREREQUISITO_PENDENTE',
    );
  });

  it('bloqueia turma lotada', () => {
    expect(avaliarMatricula({ ...livre, vagasDisponiveis: 0 })).toBe('TURMA_LOTADA');
  });

  it('permite quando resta exatamente uma vaga', () => {
    expect(avaliarMatricula({ ...livre, vagasDisponiveis: 1 })).toBeNull();
  });

  it('já aprovado tem precedência sobre turma lotada', () => {
    expect(avaliarMatricula({ ...livre, jaAprovado: true, vagasDisponiveis: 0 })).toBe(
      'JA_APROVADO',
    );
  });
});

describe('prerequisitosPendentes', () => {
  const prereqs = [{ id: 'A' }, { id: 'B' }];

  it('lista os que não foram aprovados', () => {
    expect(prerequisitosPendentes(prereqs, new Set(['A']))).toEqual([{ id: 'B' }]);
  });

  it('retorna vazio quando todos foram aprovados', () => {
    expect(prerequisitosPendentes(prereqs, new Set(['A', 'B']))).toEqual([]);
  });
});