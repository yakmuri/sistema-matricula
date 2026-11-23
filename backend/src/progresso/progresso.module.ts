import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlunosModule } from '../alunos/alunos.module';
import { HistoricoDisciplina } from '../historico/historico-disciplina.entity';
import { Matricula } from '../matriculas/matricula.entity';
import { ProgressoController } from './progresso.controller';
import { ProgressoService } from './progresso.service';

@Module({
  imports: [TypeOrmModule.forFeature([HistoricoDisciplina, Matricula]), AlunosModule],
  controllers: [ProgressoController],
  providers: [ProgressoService],
})
export class ProgressoModule {}