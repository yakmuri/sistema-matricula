import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EstruturaCurricular } from '../cursos/estrutura-curricular.entity';
import { HistoricoDisciplina } from '../historico/historico-disciplina.entity';
import { Aluno } from './aluno.entity';
import { AlunosService } from './alunos.service';

@Module({
  imports: [TypeOrmModule.forFeature([Aluno, HistoricoDisciplina, EstruturaCurricular])],
  providers: [AlunosService],
  exports: [AlunosService],
})
export class AlunosModule {}