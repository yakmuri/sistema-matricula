import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Disciplina } from '../disciplinas/disciplina.entity';
import { Matricula } from '../matriculas/matricula.entity';
import { Professor } from '../professores/professor.entity';
import { Turma } from './turma.entity';
import { TurmasController } from './turmas.controller';
import { TurmasService } from './turmas.service';

@Module({
  imports: [TypeOrmModule.forFeature([Turma, Matricula, Disciplina, Professor])],
  controllers: [TurmasController],
  providers: [TurmasService],
  exports: [TurmasService],
})
export class TurmasModule {}