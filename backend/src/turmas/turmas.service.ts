import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, ILike, Repository } from 'typeorm';
import { RegraDeNegocioException } from '../common/errors/regra-de-negocio.exception';
import { PaginacaoDto, paginar } from '../common/pagination/paginacao';
import { escapeLike } from '../common/utils/escape-like';
import { Disciplina } from '../disciplinas/disciplina.entity';
import { Matricula, SituacaoMatricula } from '../matriculas/matricula.entity';
import { Professor } from '../professores/professor.entity';
import { CriarTurmaDto } from './dto/turma.dto';
import { Turma } from './turma.entity';

const paraResposta = (t: Turma, ocupadas: number) => ({
  id: t.id,
  vagas: t.vagas,
  ocupadas,
  disponiveis: t.vagas - ocupadas,
  disciplina: {
    id: t.disciplina.id,
    codigo: t.disciplina.codigo,
    nome: t.disciplina.nome,
    cargaHoraria: t.disciplina.cargaHoraria,
  },
  professor: { id: t.professor.id, nome: t.professor.nome },
});

@Injectable()
export class TurmasService {
  constructor(
    @InjectRepository(Turma) private readonly turmas: Repository<Turma>,
    @InjectRepository(Matricula) private readonly matriculas: Repository<Matricula>,
    @InjectRepository(Disciplina) private readonly disciplinas: Repository<Disciplina>,
    @InjectRepository(Professor) private readonly professores: Repository<Professor>,
    private readonly dataSource: DataSource,
  ) {}

  async listar({ page, pageSize, q }: PaginacaoDto) {
    const like = q ? `%${escapeLike(q)}%` : undefined;
    const [data, total] = await this.turmas.findAndCount({
      where: like
        ? [
            { disciplina: { codigo: ILike(like) } },
            { disciplina: { nome: ILike(like) } },
            { professor: { nome: ILike(like) } },
          ]
        : undefined,
      relations: { disciplina: true, professor: true },
      order: { disciplina: { codigo: 'ASC' }, id: 'ASC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    const ocupadas = await this.contarOcupadas(data.map((t) => t.id));
    return paginar(
      data.map((t) => paraResposta(t, ocupadas.get(t.id) ?? 0)),
      total,
      { page, pageSize },
    );
  }

  async buscar(id: string) {
    const turma = await this.turmas.findOne({
      where: { id },
      relations: { disciplina: true, professor: true },
    });
    if (!turma) throw new NotFoundException('Turma não encontrada');
    const ocupadas = await this.contarOcupadas([id]);
    return paraResposta(turma, ocupadas.get(id) ?? 0);
  }

  async criar(dto: CriarTurmaDto) {
    if (!(await this.disciplinas.existsBy({ id: dto.disciplinaId }))) {
      throw new RegraDeNegocioException('DISCIPLINA_INEXISTENTE', 'Disciplina não encontrada');
    }
    if (!(await this.professores.existsBy({ id: dto.professorId }))) {
      throw new RegraDeNegocioException('PROFESSOR_INEXISTENTE', 'Professor não encontrado');
    }
    const turma = await this.turmas.save(this.turmas.create(dto));
    return this.buscar(turma.id);
  }

  // Regra 5: nunca abaixo do número de alunos matriculados.
  // O lock na linha da turma serializa esta operação com novas matrículas.
  async atualizarVagas(id: string, vagas: number) {
    await this.dataSource.transaction(async (m) => {
      const turma = await m.findOne(Turma, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!turma) throw new NotFoundException('Turma não encontrada');

      const ocupadas = await m.count(Matricula, {
        where: { turmaId: id, situacao: SituacaoMatricula.ATIVA },
      });
      if (vagas < ocupadas) {
        throw new RegraDeNegocioException(
          'VAGAS_ABAIXO_DO_MATRICULADO',
          `A turma tem ${ocupadas} aluno(s) matriculado(s); as vagas não podem ser menores que isso`,
          422,
          { ocupadas },
        );
      }
      turma.vagas = vagas;
      await m.save(turma);
    });
    return this.buscar(id);
  }

  // Matrículas ativas por turma. Reutilizado pelas ofertas do aluno (etapa 5).
  async contarOcupadas(turmaIds: string[]): Promise<Map<string, number>> {
    if (!turmaIds.length) return new Map();
    const linhas = await this.matriculas
      .createQueryBuilder('m')
      .select('m.turmaId', 'turmaId')
      .addSelect('COUNT(*)', 'total')
      .where('m.turmaId IN (:...turmaIds)', { turmaIds })
      .andWhere('m.situacao = :situacao', { situacao: SituacaoMatricula.ATIVA })
      .groupBy('m.turmaId')
      .getRawMany<{ turmaId: string; total: string }>();
    return new Map(linhas.map((l) => [l.turmaId, Number(l.total)]));
  }
}