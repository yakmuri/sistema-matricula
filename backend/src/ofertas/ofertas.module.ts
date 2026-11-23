import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlunosModule } from '../alunos/alunos.module';
import { Disciplina } from '../disciplinas/disciplina.entity';
import { Matricula } from '../matriculas/matricula.entity';
import { Turma } from '../turmas/turma.entity';
import { TurmasModule } from '../turmas/turmas.module';
import { OfertasController } from './ofertas.controller';
import { OfertasService } from './ofertas.service';

@Module({
  imports: [TypeOrmModule.forFeature([Turma, Disciplina, Matricula]), AlunosModule, TurmasModule],
  controllers: [OfertasController],
  providers: [OfertasService],
})
export class OfertasModule {}