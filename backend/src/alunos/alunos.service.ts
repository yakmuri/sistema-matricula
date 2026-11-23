import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EstruturaDoCurso } from '../cursos/classificacao';
import { EstruturaCurricular } from '../cursos/estrutura-curricular.entity';
import {
  HistoricoDisciplina,
  SituacaoHistorico,
} from '../historico/historico-disciplina.entity';
import { Aluno } from './aluno.entity';

@Injectable()
export class AlunosService {
  constructor(
    @InjectRepository(Aluno) private readonly alunos: Repository<Aluno>,
    @InjectRepository(HistoricoDisciplina) private readonly historico: Repository<HistoricoDisciplina>,
    @InjectRepository(EstruturaCurricular) private readonly estrutura: Repository<EstruturaCurricular>,
  ) {}

  // O aluno é sempre resolvido a partir do usuário do token (regra 9).
  async buscarPorUsuario(usuarioId: string): Promise<Aluno> {
    const aluno = await this.alunos.findOne({
      where: { usuarioId },
      relations: { curso: true },
    });
    if (!aluno) throw new NotFoundException('Aluno não encontrado');
    return aluno;
  }

  async disciplinasAprovadas(alunoId: string): Promise<Set<string>> {
    const linhas = await this.historico.findBy({
      alunoId,
      situacao: SituacaoHistorico.APROVADO,
    });
    return new Set(linhas.map((l) => l.disciplinaId));
  }

  async estruturaDoCurso(cursoId: string): Promise<EstruturaDoCurso> {
    const linhas = await this.estrutura.findBy({ cursoId });
    return new Map(linhas.map((l) => [l.disciplinaId, l.tipo]));
  }
}