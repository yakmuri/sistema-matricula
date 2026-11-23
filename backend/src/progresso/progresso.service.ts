import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlunosService } from '../alunos/alunos.service';
import { Disciplina } from '../disciplinas/disciplina.entity';
import {
  HistoricoDisciplina,
  SituacaoHistorico,
} from '../historico/historico-disciplina.entity';
import { Matricula, SituacaoMatricula } from '../matriculas/matricula.entity';
import { calcularProgresso } from './calculo-progresso';

const cursada = (d: Disciplina) => ({ disciplinaId: d.id, cargaHoraria: d.cargaHoraria });

@Injectable()
export class ProgressoService {
  constructor(
    @InjectRepository(HistoricoDisciplina) private readonly historico: Repository<HistoricoDisciplina>,
    @InjectRepository(Matricula) private readonly matriculas: Repository<Matricula>,
    private readonly alunos: AlunosService,
  ) {}

  async obter(usuarioId: string) {
    const aluno = await this.alunos.buscarPorUsuario(usuarioId);

    const [estrutura, aprovadas, ativas] = await Promise.all([
      this.alunos.estruturaDoCurso(aluno.cursoId),
      this.historico.find({
        where: { alunoId: aluno.id, situacao: SituacaoHistorico.APROVADO },
        relations: { disciplina: true },
      }),
      this.matriculas.find({
        where: { alunoId: aluno.id, situacao: SituacaoMatricula.ATIVA },
        relations: { disciplina: true },
      }),
    ]);

    const progresso = calcularProgresso({
      exigencias: aluno.curso,
      estrutura,
      aprovadas: aprovadas.map((h) => cursada(h.disciplina)),
      emCurso: ativas.map((m) => cursada(m.disciplina)),
    });

    return {
      aluno: { id: aluno.id, nome: aluno.nome },
      curso: { id: aluno.curso.id, nome: aluno.curso.nome },
      ...progresso,
    };
  }
}