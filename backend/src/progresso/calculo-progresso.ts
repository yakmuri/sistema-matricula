import { Classificacao, classificar, EstruturaDoCurso } from '../cursos/classificacao';

export interface DisciplinaCursada {
  disciplinaId: string;
  cargaHoraria: number;
}

export interface ExigenciasCurso {
  chObrigatoria: number;
  chPerfil: number;
  chLivre: number;
}

export interface GrupoProgresso {
  exigida: number;
  integralizada: number;
  emCurso: number;
  falta: number;
  percentual: number;
}

export interface Progresso {
  obrigatorias: GrupoProgresso;
  perfil: GrupoProgresso;
  livres: GrupoProgresso;
  faltaTotal: number;
  concluido: boolean;
}

interface ChPorGrupo {
  obrigatoria: number;
  perfil: number;
  livre: number;
}

function somarPorGrupo(
  disciplinas: DisciplinaCursada[],
  estrutura: EstruturaDoCurso,
  chPerfilExigida: number,
): ChPorGrupo {
  // Cada disciplina conta uma única vez.
  const unicas = new Map(disciplinas.map((d) => [d.disciplinaId, d]));
  const soma: ChPorGrupo = { obrigatoria: 0, perfil: 0, livre: 0 };

  for (const d of unicas.values()) {
    switch (classificar(d.disciplinaId, estrutura)) {
      case Classificacao.OBRIGATORIA:
        soma.obrigatoria += d.cargaHoraria;
        break;
      case Classificacao.ELETIVA_PERFIL:
        soma.perfil += d.cargaHoraria;
        break;
      default:
        soma.livre += d.cargaHoraria;
    }
  }

  // Regra 11: o que excede o exigido em perfil conta como livre.
  const excesso = Math.max(0, soma.perfil - chPerfilExigida);
  return {
    obrigatoria: soma.obrigatoria,
    perfil: soma.perfil - excesso,
    livre: soma.livre + excesso,
  };
}

function montarGrupo(exigida: number, integralizada: number, emCurso: number): GrupoProgresso {
  // Regra 13: percentual limitado a 100 (só chega a 100 quando completo) e falta nunca negativa.
  const percentual =
    exigida === 0 ? 100 : Math.min(100, Math.floor((integralizada / exigida) * 1000) / 10);
  return {
    exigida,
    integralizada,
    emCurso,
    falta: Math.max(0, exigida - integralizada),
    percentual,
  };
}

export function calcularProgresso(entrada: {
  exigencias: ExigenciasCurso;
  estrutura: EstruturaDoCurso;
  aprovadas: DisciplinaCursada[]; // Regra 12: só aprovações do histórico
  emCurso: DisciplinaCursada[]; // matrículas ativas
}): Progresso {
  const { exigencias, estrutura } = entrada;
  const feito = somarPorGrupo(entrada.aprovadas, estrutura, exigencias.chPerfil);
  const andamento = somarPorGrupo(entrada.emCurso, estrutura, exigencias.chPerfil);

  const obrigatorias = montarGrupo(exigencias.chObrigatoria, feito.obrigatoria, andamento.obrigatoria);
  const perfil = montarGrupo(exigencias.chPerfil, feito.perfil, andamento.perfil);
  const livres = montarGrupo(exigencias.chLivre, feito.livre, andamento.livre);
  const faltaTotal = obrigatorias.falta + perfil.falta + livres.falta;

  return { obrigatorias, perfil, livres, faltaTotal, concluido: faltaTotal === 0 };
}