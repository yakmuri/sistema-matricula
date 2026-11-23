import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { AlunosService } from '../alunos/alunos.service';
import { RegraDeNegocioException } from '../common/errors/regra-de-negocio.exception';
import { Classificacao, classificar, EstruturaDoCurso } from '../cursos/classificacao';
import { Disciplina } from '../disciplinas/disciplina.entity';
import { Turma } from '../turmas/turma.entity';
import { Matricula, SituacaoMatricula } from './matricula.entity';
import {
  avaliarMatricula,
  type CodigoBloqueio,
  MENSAGENS_BLOQUEIO,
  prerequisitosPendentes,
} from './regras-matricula';

const STATUS_BLOQUEIO: Record<CodigoBloqueio, HttpStatus> = {
  JA_APROVADO: HttpStatus.UNPROCESSABLE_ENTITY,
  MATRICULA_DUPLICADA: HttpStatus.CONFLICT,
  PREREQUISITO_PENDENTE: HttpStatus.UNPROCESSABLE_ENTITY,
  TURMA_LOTADA: HttpStatus.CONFLICT,
};

const paraResposta = (m: Matricula, classificacao: Classificacao) => ({
  id: m.id,
  situacao: m.situacao,
  criadaEm: m.criadaEm,
  turmaId: m.turmaId,
  classificacao,
  disciplina: {
    id: m.disciplina.id,
    codigo: m.disciplina.codigo,
    nome: m.disciplina.nome,
    cargaHoraria: m.disciplina.cargaHoraria,
  },
  professor: { id: m.turma.professor.id, nome: m.turma.professor.nome },
});

@Injectable()
export class MatriculasService {
  constructor(
    @InjectRepository(Matricula) private readonly repo: Repository<Matricula>,
    private readonly alunos: AlunosService,
    private readonly dataSource: DataSource,
  ) {}

  async listarAtivas(usuarioId: string) {
    const aluno = await this.alunos.buscarPorUsuario(usuarioId);
    const [matriculas, estrutura] = await Promise.all([
      this.repo.find({
        where: { alunoId: aluno.id, situacao: SituacaoMatricula.ATIVA },
        relations: { turma: { professor: true }, disciplina: true },
        order: { criadaEm: 'DESC' },
      }),
      this.alunos.estruturaDoCurso(aluno.cursoId),
    ]);
    return {
      data: matriculas.map((m) => paraResposta(m, classificar(m.disciplinaId, estrutura))),
    };
  }

  async matricular(usuarioId: string, turmaId: string) {
    const aluno = await this.alunos.buscarPorUsuario(usuarioId);
    const estrutura = await this.alunos.estruturaDoCurso(aluno.cursoId);

    try {
      const matriculaId = await this.dataSource.transaction(async (m) => {
        // O lock na turma serializa matrículas concorrentes: sem ele, duas pessoas
        // poderiam ocupar a última vaga ao mesmo tempo.
        const turma = await m.findOne(Turma, {
          where: { id: turmaId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!turma) throw new NotFoundException('Turma não encontrada');

        const disciplina = await m.findOneOrFail(Disciplina, {
          where: { id: turma.disciplinaId },
          relations: { prerequisitos: true },
        });
        const aprovadas = await this.alunos.disciplinasAprovadas(aluno.id);
        const jaMatriculado = await m.existsBy(Matricula, {
          alunoId: aluno.id,
          disciplinaId: turma.disciplinaId,
          situacao: SituacaoMatricula.ATIVA,
        });
        const ocupadas = await m.countBy(Matricula, {
          turmaId,
          situacao: SituacaoMatricula.ATIVA,
        });

        const pendentes = prerequisitosPendentes(disciplina.prerequisitos, aprovadas);
        const bloqueio = avaliarMatricula({
          jaAprovado: aprovadas.has(turma.disciplinaId),
          jaMatriculado,
          temPrerequisitoPendente: pendentes.length > 0,
          vagasDisponiveis: turma.vagas - ocupadas,
        });
        if (bloqueio) {
          throw new RegraDeNegocioException(
            bloqueio,
            MENSAGENS_BLOQUEIO[bloqueio],
            STATUS_BLOQUEIO[bloqueio],
            bloqueio === 'PREREQUISITO_PENDENTE'
              ? { prerequisitosPendentes: pendentes.map((p) => p.codigo) }
              : undefined,
          );
        }

        const criada = await m.save(
          m.create(Matricula, {
            alunoId: aluno.id,
            turmaId,
            disciplinaId: turma.disciplinaId,
          }),
        );
        return criada.id;
      });

      return await this.buscarDoAluno(aluno.id, matriculaId, estrutura);
    } catch (erro) {
      // Rede de segurança: o índice único parcial barra duplicidade mesmo em corrida.
      if (erro instanceof QueryFailedError && (erro as any).driverError?.code === '23505') {
        throw new RegraDeNegocioException(
          'MATRICULA_DUPLICADA',
          MENSAGENS_BLOQUEIO.MATRICULA_DUPLICADA,
          HttpStatus.CONFLICT,
        );
      }
      throw erro;
    }
  }

  // Regras 8 e 9: só cancela matrícula ATIVA do próprio aluno; a vaga volta
  // porque as vagas ocupadas são calculadas só com matrículas ativas.
  async cancelar(usuarioId: string, matriculaId: string) {
    const aluno = await this.alunos.buscarPorUsuario(usuarioId);

    const resultado = await this.repo.update(
      { id: matriculaId, alunoId: aluno.id, situacao: SituacaoMatricula.ATIVA },
      { situacao: SituacaoMatricula.CANCELADA, canceladaEm: new Date() },
    );
    if (resultado.affected) return;

    // Matrícula de outro aluno responde igual a inexistente (não vaza existência).
    if (await this.repo.existsBy({ id: matriculaId, alunoId: aluno.id })) {
      throw new RegraDeNegocioException(
        'MATRICULA_JA_CANCELADA',
        'Esta matrícula já foi cancelada',
      );
    }
    throw new NotFoundException('Matrícula não encontrada');
  }

  private async buscarDoAluno(alunoId: string, id: string, estrutura: EstruturaDoCurso) {
    const matricula = await this.repo.findOneOrFail({
      where: { id, alunoId },
      relations: { turma: { professor: true }, disciplina: true },
    });
    return paraResposta(matricula, classificar(matricula.disciplinaId, estrutura));
  }
}