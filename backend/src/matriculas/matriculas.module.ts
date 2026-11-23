import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlunosModule } from '../alunos/alunos.module';
import { Matricula } from './matricula.entity';
import { MatriculasController } from './matriculas.controller';
import { MatriculasService } from './matriculas.service';

@Module({
  imports: [TypeOrmModule.forFeature([Matricula]), AlunosModule],
  controllers: [MatriculasController],
  providers: [MatriculasService],
})
export class MatriculasModule {}