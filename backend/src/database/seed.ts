import 'dotenv/config';
import { hash } from 'bcryptjs';
import { EntityManager } from 'typeorm';
import dataSource from './data-source';
import { Aluno } from '../alunos/aluno.entity';
import { Curso } from '../cursos/curso.entity';
import {
  EstruturaCurricular,
  TipoDisciplina,
} from '../cursos/estrutura-curricular.entity';
import { Disciplina } from '../disciplinas/disciplina.entity';
import {
  HistoricoDisciplina,
  SituacaoHistorico,
} from '../historico/historico-disciplina.entity';
import { Matricula } from '../matriculas/matricula.entity';
import { Professor } from '../professores/professor.entity';
import { Turma } from '../turmas/turma.entity';
import { Perfil, Usuario } from '../usuarios/usuario.entity';

// Credenciais apenas para desenvolvimento.
const SENHA_SECRETARIA = 'secretaria123';
const SENHA_ALUNO = 'aluno123';

type DisciplinaSeed = { codigo: string; nome: string; ch: number; pre?: string[] };

const DISCIPLINAS: DisciplinaSeed[] = [
  { codigo: 'IF668', nome: 'Introdução à Programação', ch: 60 },
  { codigo: 'IF669', nome: 'Algoritmos e Estruturas de Dados', ch: 60, pre: ['IF668'] },
  { codigo: 'IF670', nome: 'Programação Orientada a Objetos', ch: 60, pre: ['IF669'] },
  { codigo: 'IF671', nome: 'Banco de Dados', ch: 60, pre: ['IF669'] },
  { codigo: 'IF672', nome: 'Redes de Computadores', ch: 60 },
  { codigo: 'IF673', nome: 'Engenharia de Software', ch: 60, pre: ['IF670'] },
  { codigo: 'IF674', nome: 'Inteligência Artificial', ch: 60, pre: ['IF669'] },
  { codigo: 'IF675', nome: 'Computação Gráfica', ch: 45, pre: ['IF669'] },
  { codigo: 'IF676', nome: 'Segurança da Informação', ch: 30 },
  { codigo: 'MA111', nome: 'Cálculo 1', ch: 60 },
  { codigo: 'MA112', nome: 'Álgebra Linear', ch: 60 },
  { codigo: 'MA113', nome: 'Estatística', ch: 45 },
  { codigo: 'ADM101', nome: 'Empreendedorismo', ch: 30 },
  { codigo: 'FIL201', nome: 'Filosofia da Ciência', ch: 30 },
  { codigo: 'ART101', nome: 'Introdução à Música', ch: 30 },
];

// Disciplinas compartilhadas com classificação diferente entre os cursos:
// IF670 e IF672 (obrigatórias em CC, perfil em SI), IF673 (perfil em CC, obrigatória em SI),
// MA113 e ADM101 (obrigatórias em SI, livres em CC), MA111 e MA112 (obrigatórias/livres em CC/SI).
const ESTRUTURA_CC = {
  obrigatorias: ['IF668', 'IF669', 'IF670', 'IF671', 'IF672', 'MA111', 'MA112'], // 420h
  perfil: ['IF673', 'IF674', 'IF675', 'IF676'],
};
const ESTRUTURA_SI = {
  obrigatorias: ['IF668', 'IF669', 'IF671', 'IF673', 'MA113', 'ADM101'], // 315h
  perfil: ['IF670', 'IF672', 'IF674', 'IF676'],
};

const PROFESSORES = [
  { nome: 'Marcos Lima', email: 'marcos.lima@univ.edu.br' },
  { nome: 'Helena Souza', email: 'helena.souza@univ.edu.br' },
  { nome: 'Rafael Costa', email: 'rafael.costa@univ.edu.br' },
  { nome: 'Juliana Alves', email: 'juliana.alves@univ.edu.br' },
];

// IF676 tem 1 vaga de propósito, para demonstrar turma lotada.
const TURMAS: { codigo: string; professor: number; vagas: number }[] = [
  { codigo: 'IF668', professor: 0, vagas: 50 },
  { codigo: 'IF669', professor: 1, vagas: 40 },
  { codigo: 'IF670', professor: 2, vagas: 35 },
  { codigo: 'IF671', professor: 1, vagas: 30 },
  { codigo: 'IF672', professor: 3, vagas: 30 },
  { codigo: 'IF673', professor: 0, vagas: 25 },
  { codigo: 'IF674', professor: 2, vagas: 30 },
  { codigo: 'IF675', professor: 3, vagas: 30 },
  { codigo: 'IF676', professor: 0, vagas: 1 },
  { codigo: 'MA111', professor: 1, vagas: 60 },
  { codigo: 'MA112', professor: 2, vagas: 40 },
  { codigo: 'MA113', professor: 3, vagas: 40 },
  { codigo: 'ADM101', professor: 0, vagas: 40 },
  { codigo: 'FIL201', professor: 1, vagas: 40 },
  { codigo: 'ART101', professor: 2, vagas: 40 },
];

function buscar<T>(mapa: Map<string, T>, chave: string): T {
  const valor = mapa.get(chave);
  if (!valor) throw new Error(`Seed inconsistente: "${chave}" não encontrado`);
  return valor;
}

async function popular(m: EntityManager) {
  // Disciplinas (primeiro sem pré-requisitos, depois ligando-os)
  const disciplinas = new Map<string, Disciplina>();
  for (const d of DISCIPLINAS) {
    const criada = await m.save(
      m.create(Disciplina, { codigo: d.codigo, nome: d.nome, cargaHoraria: d.ch }),
    );
    disciplinas.set(d.codigo, criada);
  }
  for (const d of DISCIPLINAS) {
    if (!d.pre?.length) continue;
    const disciplina = buscar(disciplinas, d.codigo);
    disciplina.prerequisitos = d.pre.map((c) => buscar(disciplinas, c));
    await m.save(disciplina);
  }

  // Cursos e estruturas curriculares
  const cc = await m.save(
    m.create(Curso, {
      nome: 'Ciência da Computação',
      chObrigatoria: 420,
      chPerfil: 120,
      chLivre: 60,
    }),
  );
  const si = await m.save(
    m.create(Curso, {
      nome: 'Sistemas de Informação',
      chObrigatoria: 315,
      chPerfil: 120,
      chLivre: 60,
    }),
  );

  const salvarEstrutura = async (
    curso: Curso,
    estrutura: { obrigatorias: string[]; perfil: string[] },
  ) => {
    const linhas = [
      ...estrutura.obrigatorias.map((c) => ({ c, tipo: TipoDisciplina.OBRIGATORIA })),
      ...estrutura.perfil.map((c) => ({ c, tipo: TipoDisciplina.ELETIVA_PERFIL })),
    ];
    for (const { c, tipo } of linhas) {
      await m.save(
        m.create(EstruturaCurricular, {
          cursoId: curso.id,
          disciplinaId: buscar(disciplinas, c).id,
          tipo,
        }),
      );
    }
  };
  await salvarEstrutura(cc, ESTRUTURA_CC);
  await salvarEstrutura(si, ESTRUTURA_SI);

  // Secretaria
  await m.save(
    m.create(Usuario, {
      username: 'secretaria',
      senhaHash: await hash(SENHA_SECRETARIA, 10),
      perfil: Perfil.SECRETARIA,
    }),
  );

  // Alunos
  const criarAluno = async (username: string, nome: string, curso: Curso) => {
    const usuario = await m.save(
      m.create(Usuario, {
        username,
        senhaHash: await hash(SENHA_ALUNO, 10),
        perfil: Perfil.ALUNO,
      }),
    );
    return m.save(m.create(Aluno, { nome, usuarioId: usuario.id, cursoId: curso.id }));
  };
  const ana = await criarAluno('ana', 'Ana Beatriz', cc);
  const bruno = await criarAluno('bruno', 'Bruno Carvalho', cc);
  const carla = await criarAluno('carla', 'Carla Mendes', si);
  const diego = await criarAluno('diego', 'Diego Ramos', si);

  // Histórico
  const registrarHistorico = async (
    aluno: Aluno,
    aprovadas: string[],
    reprovadas: string[],
  ) => {
    const linhas = [
      ...aprovadas.map((c) => ({ c, situacao: SituacaoHistorico.APROVADO })),
      ...reprovadas.map((c) => ({ c, situacao: SituacaoHistorico.REPROVADO })),
    ];
    for (const { c, situacao } of linhas) {
      await m.save(
        m.create(HistoricoDisciplina, {
          alunoId: aluno.id,
          disciplinaId: buscar(disciplinas, c).id,
          situacao,
        }),
      );
    }
  };
  // Ana (CC): começando; reprovada em Banco de Dados e Álgebra Linear.
  await registrarHistorico(ana, ['IF668', 'IF669', 'IF670', 'MA111', 'FIL201'], ['IF671', 'MA112']);
  // Bruno (CC): obrigatórias completas e perfil excedendo o exigido (165h de 120h),
  // então o excedente vira eletiva livre (rega 11) e o percentual trava em 100% (regra 13).
  await registrarHistorico(
    bruno,
    ['IF668', 'IF669', 'IF670', 'IF671', 'IF672', 'MA111', 'MA112', 'IF673', 'IF674', 'IF675', 'ART101'],
    ['IF676'],
  );
  // Carla (SI): IF670 conta como perfil para ela (e é obrigatória para a Ana, de CC).
  await registrarHistorico(carla, ['IF668', 'IF669', 'IF670', 'MA113', 'MA111'], ['IF671', 'ADM101']);
  // Diego (SI): reprovou IF669, então está bloqueado nas disciplinas que dependem dela.
  await registrarHistorico(diego, ['IF668'], ['IF669']);

  // Professores e turmas do semestre corrente
  const professores: Professor[] = [];
  for (const p of PROFESSORES) {
    professores.push(await m.save(m.create(Professor, p)));
  }
  const turmas = new Map<string, Turma>();
  for (const t of TURMAS) {
    const turma = await m.save(
      m.create(Turma, {
        disciplinaId: buscar(disciplinas, t.codigo).id,
        professorId: professores[t.professor].id,
        vagas: t.vagas,
      }),
    );
    turmas.set(t.codigo, turma);
  }

  // Matrículas ativas da Ana: uma em turma com vagas e uma na turma de 1 vaga (lotada).
  for (const codigo of ['IF673', 'IF676']) {
    await m.save(
      m.create(Matricula, {
        alunoId: ana.id,
        turmaId: buscar(turmas, codigo).id,
        disciplinaId: buscar(disciplinas, codigo).id,
      }),
    );
  }
}

async function executar() {
  const reset = process.argv.includes('--reset');
  if (reset && process.env.NODE_ENV === 'production') {
    throw new Error('--reset é proibido em produção');
  }

  await dataSource.initialize();
  try {
    if (reset) {
      await dataSource.query(
        `TRUNCATE TABLE "matriculas", "historico_disciplinas", "turmas", "alunos", "usuarios",
         "estrutura_curricular", "disciplina_prerequisitos", "disciplinas", "professores", "cursos" CASCADE`,
      );
    } else if ((await dataSource.getRepository(Usuario).count()) > 0) {
      console.log('Seed já aplicado. Use "npm run seed -- --reset" para recriar os dados.');
      return;
    }

    await dataSource.transaction(popular);

    console.log('Seed concluído (credenciais de desenvolvimento):');
    console.log(`  secretaria / ${SENHA_SECRETARIA}`);
    console.log(`  ana, bruno (Ciência da Computação) / ${SENHA_ALUNO}`);
    console.log(`  carla, diego (Sistemas de Informação) / ${SENHA_ALUNO}`);
  } finally {
    await dataSource.destroy();
  }
}

executar().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
