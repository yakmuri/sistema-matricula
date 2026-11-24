import { INestApplication } from '@nestjs/common';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { Aluno } from '../../src/alunos/aluno.entity';
import { Curso } from '../../src/cursos/curso.entity';
import {
  EstruturaCurricular,
  TipoDisciplina,
} from '../../src/cursos/estrutura-curricular.entity';
import { Disciplina } from '../../src/disciplinas/disciplina.entity';
import {
  HistoricoDisciplina,
  SituacaoHistorico,
} from '../../src/historico/historico-disciplina.entity';
import { Professor } from '../../src/professores/professor.entity';
import { Turma } from '../../src/turmas/turma.entity';
import { Perfil, Usuario } from '../../src/usuarios/usuario.entity';

export const SENHA = 'senha123';

export async function criarCurso(app: INestApplication, nome = 'Curso Teste') {
  return app.get(DataSource).getRepository(Curso).save({
    nome,
    chObrigatoria: 120,
    chPerfil: 60,
    chLivre: 30,
  });
}

export async function criarDisciplina(
  app: INestApplication,
  codigo: string,
  cargaHoraria = 60,
  prerequisitos: Disciplina[] = [],
) {
  const repo = app.get(DataSource).getRepository(Disciplina);
  return repo.save(
    repo.create({ codigo, nome: `Disciplina ${codigo}`, cargaHoraria, prerequisitos }),
  );
}

export async function vincular(
  app: INestApplication,
  curso: Curso,
  disciplina: Disciplina,
  tipo: TipoDisciplina,
) {
  await app.get(DataSource).getRepository(EstruturaCurricular).save({
    cursoId: curso.id,
    disciplinaId: disciplina.id,
    tipo,
  });
}

export async function criarProfessor(app: INestApplication, email = 'prof@univ.edu.br') {
  return app.get(DataSource).getRepository(Professor).save({ nome: 'Prof', email });
}

export async function criarTurma(
  app: INestApplication,
  disciplina: Disciplina,
  professor: Professor,
  vagas = 10,
) {
  return app.get(DataSource).getRepository(Turma).save({
    disciplinaId: disciplina.id,
    professorId: professor.id,
    vagas,
  });
}

export async function criarAluno(app: INestApplication, username: string, curso: Curso) {
  const ds = app.get(DataSource);
  const usuario = await ds.getRepository(Usuario).save({
    username,
    senhaHash: await hash(SENHA, 4),
    perfil: Perfil.ALUNO,
  });
  return ds.getRepository(Aluno).save({ nome: username, usuarioId: usuario.id, cursoId: curso.id });
}

export async function criarSecretaria(app: INestApplication, username = 'secretaria') {
  return app.get(DataSource).getRepository(Usuario).save({
    username,
    senhaHash: await hash(SENHA, 4),
    perfil: Perfil.SECRETARIA,
  });
}

export async function registrarHistorico(
  app: INestApplication,
  aluno: Aluno,
  disciplina: Disciplina,
  situacao: SituacaoHistorico,
) {
  await app.get(DataSource).getRepository(HistoricoDisciplina).save({
    alunoId: aluno.id,
    disciplinaId: disciplina.id,
    situacao,
  });
}

export async function tokenDe(app: INestApplication, username: string) {
  const res = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ username, password: SENHA })
    .expect(200);
  return `Bearer ${res.body.accessToken}`;
}