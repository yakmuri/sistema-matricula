import { ApiError } from './http';

const MENSAGENS: Record<string, string> = {
  REDE: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
  NAO_AUTENTICADO: 'Usuário ou senha inválidos.',
  ACESSO_NEGADO: 'Você não tem acesso a este recurso.',
  MUITAS_REQUISICOES: 'Muitas tentativas. Aguarde um instante e tente novamente.',
  TURMA_LOTADA: 'Esta turma está lotada.',
  JA_APROVADO: 'Você já foi aprovado nesta disciplina.',
  MATRICULA_DUPLICADA: 'Você já está matriculado nesta disciplina.',
  MATRICULA_JA_CANCELADA: 'Esta matrícula já foi cancelada.',
  CODIGO_DUPLICADO: 'Já existe uma disciplina com este código.',
  EMAIL_DUPLICADO: 'Já existe um professor com este e-mail.',
  VAGAS_ABAIXO_DO_MATRICULADO: 'As vagas não podem ser menores que o número de alunos matriculados.',
  PREREQUISITO_CICLICO: 'Esses pré-requisitos criariam uma dependência circular entre disciplinas.',
  PREREQUISITO_AUTORREFERENCIA: 'Uma disciplina não pode ser pré-requisito dela mesma.',
  PREREQUISITO_INEXISTENTE: 'Um dos pré-requisitos informados não existe.',
  DISCIPLINA_INEXISTENTE: 'Disciplina não encontrada.',
  PROFESSOR_INEXISTENTE: 'Professor não encontrado.',
};

export function mensagemDeErro(erro: unknown): string {
  if (!(erro instanceof ApiError)) return 'Ocorreu um erro inesperado.';

  if (erro.code === 'PREREQUISITO_PENDENTE') {
    const faltam = (erro.details as { prerequisitosPendentes?: string[] } | undefined)
      ?.prerequisitosPendentes;
    return faltam?.length
      ? `Você precisa ser aprovado antes em: ${faltam.join(', ')}.`
      : 'Você ainda não cumpriu os pré-requisitos desta disciplina.';
  }
  if (erro.code === 'VALIDACAO' && Array.isArray(erro.details)) {
    return (erro.details as string[]).join(' ');
  }
  return MENSAGENS[erro.code] ?? erro.message;
}
