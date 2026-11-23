
export type CodigoBloqueio =
  | 'JA_APROVADO'
  | 'MATRICULA_DUPLICADA'
  | 'PREREQUISITO_PENDENTE'
  | 'TURMA_LOTADA';

export const MENSAGENS_BLOQUEIO: Record<CodigoBloqueio, string> = {
  JA_APROVADO: 'Você já foi aprovado nesta disciplina',
  MATRICULA_DUPLICADA: 'Você já está matriculado nesta disciplina',
  PREREQUISITO_PENDENTE:
    'Você ainda não foi aprovado em todos os pré-requisitos desta disciplina',
  TURMA_LOTADA: 'A turma está lotada',
};

export interface ContextoMatricula {
  jaAprovado: boolean;
  jaMatriculado: boolean;
  temPrerequisitoPendente: boolean;
  vagasDisponiveis: number;
}

// Retorna o primeiro motivo que impede a matrícula, ou null se ela é permitida.
export function avaliarMatricula(c: ContextoMatricula): CodigoBloqueio | null {
  if (c.jaAprovado) return 'JA_APROVADO'; // regra 7 (reprovado pode repetir)
  if (c.jaMatriculado) return 'MATRICULA_DUPLICADA';
  if (c.temPrerequisitoPendente) return 'PREREQUISITO_PENDENTE'; // requisito extra
  if (c.vagasDisponiveis <= 0) return 'TURMA_LOTADA'; // regra 6
  return null;
}

export function prerequisitosPendentes<T extends { id: string }>(
  prerequisitos: T[],
  aprovadas: Set<string>,
): T[] {
  return prerequisitos.filter((p) => !aprovadas.has(p.id));
}