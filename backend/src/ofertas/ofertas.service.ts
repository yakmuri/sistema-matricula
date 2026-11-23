import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, In, Repository } from 'typeorm';
import { AlunosService } from '../alunos/alunos.service';
import { PaginacaoDto, paginar } from '../common/pagination/paginacao';
import { escapeLike } from '../common/utils/escape-like';
import { classificar } from '../cursos/classificacao';
import { Disciplina } from '../disciplinas/disciplina.entity';
import { Matricula, SituacaoMatricula } from '../matriculas/matricula.entity';
import { avaliarMatricula, prerequisitosPendentes } from '../matriculas/regras-matricula';
import { Turma } from '../turmas/turma.entity';
import { TurmasService } from '../turmas/turmas.service';

@Injectable()
export class OfertasService {
  constructor(
    @InjectRepository(Turma) private readonly turmas: Repository<Turma>,
    @InjectRepository(Disciplina) private readonly disciplinas: Repository<Disciplina>,
    @InjectRepository(Matricula) private readonly matriculas: Repository<Matricula>,
    private readonly alunos: AlunosService,
    private readonly turmasService: TurmasService,
  ) {}

  async listar(usuarioId: string, { page, pageSize, q }: PaginacaoDto) {
    const aluno = await this.alunos.buscarPorUsuario(usuarioId);
    const like = q ? `%${escapeLike(q)}%` : undefined;

    const [turmas, total] = await this.turmas.findAndCount({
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

    const disciplinaIds = [...new Set(turmas.map((t) => t.disciplinaId))];
    const [ocupadas, estrutura, aprovadas, ativas, comPrerequisitos] = await Promise.all([
      this.turmasService.contarOcupadas(turmas.map((t) => t.id)),
      this.alunos.estruturaDoCurso(aluno.cursoId),
      this.alunos.disciplinasAprovadas(aluno.id),
      this.matriculas.findBy({ alunoId: aluno.id, situacao: SituacaoMatricula.ATIVA }),
      disciplinaIds.length
        ? this.disciplinas.find({
            where: { id: In(disciplinaIds) },
            relations: { prerequisitos: true },
          })
        : [],
    ]);

    const disciplinasAtivas = new Set(ativas.map((m) => m.disciplinaId));
    const prerequisitosPor = new Map(comPrerequisitos.map((d) => [d.id, d.prerequisitos]));

    const data = turmas.map((t) => {
      const prerequisitos = prerequisitosPor.get(t.disciplinaId) ?? [];
      const disponiveis = t.vagas - (ocupadas.get(t.id) ?? 0);
      const motivoBloqueio = avaliarMatricula({
        jaAprovado: aprovadas.has(t.disciplinaId),
        jaMatriculado: disciplinasAtivas.has(t.disciplinaId),
        temPrerequisitoPendente: prerequisitosPendentes(prerequisitos, aprovadas).length > 0,
        vagasDisponiveis: disponiveis,
      });

      return {
        id: t.id,
        vagas: t.vagas,
        disponiveis,
        disciplina: {
          id: t.disciplina.id,
          codigo: t.disciplina.codigo,
          nome: t.disciplina.nome,
          cargaHoraria: t.disciplina.cargaHoraria,
        },
        professor: { id: t.professor.id, nome: t.professor.nome },
        classificacao: classificar(t.disciplinaId, estrutura),
        prerequisitos: prerequisitos
          .map((p) => ({
            id: p.id,
            codigo: p.codigo,
            nome: p.nome,
            cumprido: aprovadas.has(p.id),
          }))
          .sort((a, b) => a.codigo.localeCompare(b.codigo)),
        podeMatricular: motivoBloqueio === null,
        motivoBloqueio,
      };
    });

    return paginar(data, total, { page, pageSize });
  }
}