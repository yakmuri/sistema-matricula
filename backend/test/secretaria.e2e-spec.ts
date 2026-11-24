import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { criarApp, limparBanco } from './helpers/app';
import {
  criarAluno,
  criarCurso,
  criarDisciplina,
  criarProfessor,
  criarSecretaria,
  criarTurma,
  tokenDe,
} from './helpers/fixtures';

describe('Cadastros da secretaria', () => {
  let app: INestApplication;
  let auth: string;

  beforeAll(async () => {
    app = await criarApp();
  });
  afterAll(() => app.close());
  beforeEach(async () => {
    await limparBanco(app);
    await criarSecretaria(app);
    auth = await tokenDe(app, 'secretaria');
  });

  const http = () => request(app.getHttpServer());
  const post = (url: string, body: object) => http().post(url).set('Authorization', auth).send(body);
  const patch = (url: string, body: object) => http().patch(url).set('Authorization', auth).send(body);

  describe('disciplinas', () => {
    it('cria disciplina válida', async () => {
      const res = await post('/disciplinas', { codigo: 'if668', nome: 'Intro', cargaHoraria: 60 }).expect(201);
      expect(res.body).toMatchObject({ codigo: 'IF668', cargaHoraria: 60, prerequisitos: [] });
    });

    it('regra 1: código único (409)', async () => {
      await post('/disciplinas', { codigo: 'IF668', nome: 'A', cargaHoraria: 60 }).expect(201);
      const res = await post('/disciplinas', { codigo: 'IF668', nome: 'B', cargaHoraria: 60 }).expect(409);
      expect(res.body.code).toBe('CODIGO_DUPLICADO');
    });

    it.each([0, 10, 14, 50, 105.5, 135, 150])('regra 2: rejeita CH %s', async (ch) => {
      await post('/disciplinas', { codigo: 'XX100', nome: 'A', cargaHoraria: ch }).expect(400);
    });

    it.each([15, 30, 45, 60, 90, 120])('regra 2: aceita CH %s', async (ch) => {
      await post('/disciplinas', { codigo: `CH${ch}`, nome: 'A', cargaHoraria: ch }).expect(201);
    });

    it('edita nome e CH, e impede código duplicado na edição', async () => {
      const a = await criarDisciplina(app, 'AAA100');
      await criarDisciplina(app, 'BBB100');
      const ok = await patch(`/disciplinas/${a.id}`, { nome: 'Novo', cargaHoraria: 30 }).expect(200);
      expect(ok.body).toMatchObject({ nome: 'Novo', cargaHoraria: 30 });
      await patch(`/disciplinas/${a.id}`, { codigo: 'BBB100' }).expect(409);
    });

    it('lista com busca e paginação', async () => {
      for (const c of ['AAA100', 'AAA200', 'AAA300', 'BBB100']) await criarDisciplina(app, c);
      const res = await http()
        .get('/disciplinas?q=aaa&page=2&pageSize=2')
        .set('Authorization', auth)
        .expect(200);
      expect(res.body.meta).toMatchObject({ page: 2, pageSize: 2, total: 3, totalPages: 2 });
      expect(res.body.data).toHaveLength(1);
    });

    it('busca trata % como texto literal', async () => {
      await criarDisciplina(app, 'AAA100');
      const res = await http().get('/disciplinas?q=%25').set('Authorization', auth).expect(200);
      expect(res.body.meta.total).toBe(0);
    });
  });

  describe('pré-requisitos (requisito extra)', () => {
    it('cria disciplina com pré-requisito', async () => {
      const base = await criarDisciplina(app, 'BASE100');
      const res = await post('/disciplinas', {
        codigo: 'AVAN200',
        nome: 'Avançada',
        cargaHoraria: 60,
        prerequisitoIds: [base.id],
      }).expect(201);
      expect(res.body.prerequisitos).toEqual([expect.objectContaining({ codigo: 'BASE100' })]);
    });

    it('rejeita pré-requisito inexistente', async () => {
      const res = await post('/disciplinas', {
        codigo: 'AVAN200',
        nome: 'A',
        cargaHoraria: 60,
        prerequisitoIds: ['00000000-0000-4000-8000-000000000000'],
      }).expect(422);
      expect(res.body.code).toBe('PREREQUISITO_INEXISTENTE');
    });

    it('rejeita auto-referência', async () => {
      const a = await criarDisciplina(app, 'AAA100');
      const res = await patch(`/disciplinas/${a.id}`, { prerequisitoIds: [a.id] }).expect(422);
      expect(res.body.code).toBe('PREREQUISITO_AUTORREFERENCIA');
    });

    it('rejeita ciclo indireto (A <- B <- C, A passa a exigir C)', async () => {
      const a = await criarDisciplina(app, 'AAA100');
      const b = await criarDisciplina(app, 'BBB100', 60, [a]);
      const c = await criarDisciplina(app, 'CCC100', 60, [b]);
      const res = await patch(`/disciplinas/${a.id}`, { prerequisitoIds: [c.id] }).expect(422);
      expect(res.body.code).toBe('PREREQUISITO_CICLICO');
    });

    it('permite remover pré-requisitos', async () => {
      const a = await criarDisciplina(app, 'AAA100');
      const b = await criarDisciplina(app, 'BBB100', 60, [a]);
      const res = await patch(`/disciplinas/${b.id}`, { prerequisitoIds: [] }).expect(200);
      expect(res.body.prerequisitos).toEqual([]);
    });
  });

  describe('professores', () => {
    it('cria e lista', async () => {
      await post('/professores', { nome: 'Marcos', email: 'marcos@univ.edu.br' }).expect(201);
      const res = await http().get('/professores').set('Authorization', auth).expect(200);
      expect(res.body.meta.total).toBe(1);
    });

    it('regra 3: e-mail único, sem diferenciar maiúsculas (409)', async () => {
      await post('/professores', { nome: 'A', email: 'a@univ.edu.br' }).expect(201);
      const res = await post('/professores', { nome: 'B', email: 'A@UNIV.EDU.BR' }).expect(409);
      expect(res.body.code).toBe('EMAIL_DUPLICADO');
    });

    it('rejeita e-mail inválido', async () => {
      await post('/professores', { nome: 'A', email: 'nao-e-email' }).expect(400);
    });
  });

  describe('turmas', () => {
    it('regra 4: cria turma com disciplina, professor e vagas', async () => {
      const d = await criarDisciplina(app, 'AAA100');
      const p = await criarProfessor(app);
      const res = await post('/turmas', { disciplinaId: d.id, professorId: p.id, vagas: 30 }).expect(201);
      expect(res.body).toMatchObject({ vagas: 30, ocupadas: 0, disponiveis: 30 });
    });

    it('regra 4: exige pelo menos 1 vaga', async () => {
      const d = await criarDisciplina(app, 'AAA100');
      const p = await criarProfessor(app);
      await post('/turmas', { disciplinaId: d.id, professorId: p.id, vagas: 0 }).expect(400);
    });

    it('regra 4: exige disciplina e professor existentes', async () => {
      const d = await criarDisciplina(app, 'AAA100');
      const p = await criarProfessor(app);
      const inexistente = '00000000-0000-4000-8000-000000000000';
      const r1 = await post('/turmas', { disciplinaId: inexistente, professorId: p.id, vagas: 5 }).expect(422);
      expect(r1.body.code).toBe('DISCIPLINA_INEXISTENTE');
      const r2 = await post('/turmas', { disciplinaId: d.id, professorId: inexistente, vagas: 5 }).expect(422);
      expect(r2.body.code).toBe('PROFESSOR_INEXISTENTE');
      await post('/turmas', { vagas: 5 }).expect(400);
    });

    it('regra 5: altera vagas, mas nunca abaixo do número de matriculados', async () => {
      const curso = await criarCurso(app);
      const d = await criarDisciplina(app, 'AAA100');
      const p = await criarProfessor(app);
      const turma = await criarTurma(app, d, p, 10);
      for (const u of ['u1', 'u2', 'u3']) {
        await criarAluno(app, u, curso);
        const alunoAuth = await tokenDe(app, u);
        await http().post('/matriculas').set('Authorization', alunoAuth).send({ turmaId: turma.id }).expect(201);
      }

      const recusa = await patch(`/turmas/${turma.id}`, { vagas: 2 }).expect(422);
      expect(recusa.body.code).toBe('VAGAS_ABAIXO_DO_MATRICULADO');

      const igual = await patch(`/turmas/${turma.id}`, { vagas: 3 }).expect(200);
      expect(igual.body).toMatchObject({ vagas: 3, ocupadas: 3, disponiveis: 0 });
    });

    it('vagas de matrículas canceladas não contam como ocupadas', async () => {
      const curso = await criarCurso(app);
      const d = await criarDisciplina(app, 'AAA100');
      const p = await criarProfessor(app);
      const turma = await criarTurma(app, d, p, 5);
      await criarAluno(app, 'u1', curso);
      const alunoAuth = await tokenDe(app, 'u1');
      const m = await http().post('/matriculas').set('Authorization', alunoAuth).send({ turmaId: turma.id }).expect(201);
      await http().delete(`/matriculas/${m.body.id}`).set('Authorization', alunoAuth).expect(204);

      const res = await patch(`/turmas/${turma.id}`, { vagas: 1 }).expect(200);
      expect(res.body.ocupadas).toBe(0);
    });

    it('lista mostra vagas ocupadas e totais', async () => {
      const curso = await criarCurso(app);
      const d = await criarDisciplina(app, 'AAA100');
      const p = await criarProfessor(app);
      const turma = await criarTurma(app, d, p, 4);
      await criarAluno(app, 'u1', curso);
      const alunoAuth = await tokenDe(app, 'u1');
      await http().post('/matriculas').set('Authorization', alunoAuth).send({ turmaId: turma.id }).expect(201);

      const res = await http().get('/turmas').set('Authorization', auth).expect(200);
      expect(res.body.data[0]).toMatchObject({ vagas: 4, ocupadas: 1, disponiveis: 3 });
    });
  });
});