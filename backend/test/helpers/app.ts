import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';

export async function criarApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  await app.init();
  return app;
}

export async function limparBanco(app: INestApplication) {
  await app.get(DataSource).query(
    `TRUNCATE TABLE "matriculas", "historico_disciplinas", "turmas", "alunos", "usuarios",
     "estrutura_curricular", "disciplina_prerequisitos", "disciplinas", "professores", "cursos" CASCADE`,
  );
}