import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TipoDisciplina } from '../src/cursos/estrutura-curricular.entity';
import { SituacaoHistorico } from '../src/historico/historico-disciplina.entity';
import { criarApp, limparBanco } from './helpers/app';
import {
  criarAluno,
  criarCurso,
  criarDisciplina,
  criarProfessor,
  criarTurma,
  registrarHistorico,
  tokenDe,
  vincular,
} from './helpers/fixtures';

describe('Progresso do aluno', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await criarApp();
  });
  afterAll(() => app.close());
  beforeEach(() => limparBanco(app));

  const http = () => request(app.getHttpServer());
  const progresso = async (username: string) =>
    (await http().get('/progresso').set('Authorization', await tokenDe(app, username)).expect(200)).body;

  it('regra 10: a mesma disciplina conta diferente conforme o curso', async () => {
    const cc = await criarCurso(app, 'CC');
    const si = await criarCurso(app, 'SI');
    const d = await criarDisciplina(app, 'AAA100', 60);
    await vincular(app, cc, d, TipoDisciplina.OBRIGATORIA);
    await vincular(app, si, d, TipoDisciplina.ELETIVA_PERFIL);
    const ana = await criarAluno(app, 'ana', cc);
    const sara = await criarAluno(app, 'sara', si);
    await registrarHistorico(app, ana, d, SituacaoHistorico.APROVADO);
    await registrarHistorico(app, sara, d, SituacaoHistorico.APROVADO);

    const daAna = await progresso('ana');
    const daSara = await progresso('sara');
    expect(daAna.obrigatorias.integralizada).toBe(60);
    expect(daAna.perfil.integralizada).toBe(0);
    expect(daSara.obrigatorias.integralizada).toBe(0);
    expect(daSara.perfil.integralizada).toBe(60);
  });

  it('disciplina fora da estrutura do curso conta como eletiva livre', async () => {
    const curso = await criarCurso(app);
    const d = await criarDisciplina(app, 'AAA100', 30);
    const aluno = await criarAluno(app, 'ana', curso);
    await registrarHistorico(app, aluno, d, SituacaoHistorico.APROVADO);
    expect((await progresso('ana')).livres.integralizada).toBe(30);
  });

  it('regra 11: excesso de perfil conta como livre', async () => {
    const curso = await criarCurso(app); // perfil 60, livre 30
    const p1 = await criarDisciplina(app, 'PER100', 60);
    const p2 = await criarDisciplina(app, 'PER200', 30);
    await vincular(app, curso, p1, TipoDisciplina.ELETIVA_PERFIL);
    await vincular(app, curso, p2, TipoDisciplina.ELETIVA_PERFIL);
    const aluno = await criarAluno(app, 'ana', curso);
    await registrarHistorico(app, aluno, p1, SituacaoHistorico.APROVADO);
    await registrarHistorico(app, aluno, p2, SituacaoHistorico.APROVADO);

    const p = await progresso('ana');
    expect(p.perfil).toMatchObject({ integralizada: 60, falta: 0 });
    expect(p.livres).toMatchObject({ integralizada: 30, falta: 0 });
  });

  it('regra 12: reprovação não conta; matrículas ativas aparecem como em curso', async () => {
    const curso = await criarCurso(app);
    const ob = await criarDisciplina(app, 'OBR100', 60);
    const rep = await criarDisciplina(app, 'OBR200', 60);
    const cursando = await criarDisciplina(app, 'OBR300', 60);
    for (const d of [ob, rep, cursando]) await vincular(app, curso, d, TipoDisciplina.OBRIGATORIA);
    const aluno = await criarAluno(app, 'ana', curso);
    await registrarHistorico(app, aluno, ob, SituacaoHistorico.APROVADO);
    await registrarHistorico(app, aluno, rep, SituacaoHistorico.REPROVADO);
    const turma = await criarTurma(app, cursando, await criarProfessor(app));
    await http()
      .post('/matriculas')
      .set('Authorization', await tokenDe(app, 'ana'))
      .send({ turmaId: turma.id })
      .expect(201);

    const p = await progresso('ana');
    expect(p.obrigatorias).toMatchObject({ exigida: 120, integralizada: 60, emCurso: 60, falta: 60 });
  });

  it('cancelar a matrícula remove a CH em curso', async () => {
    const curso = await criarCurso(app);
    const d = await criarDisciplina(app, 'OBR100', 60);
    await vincular(app, curso, d, TipoDisciplina.OBRIGATORIA);
    await criarAluno(app, 'ana', curso);
    const turma = await criarTurma(app, d, await criarProfessor(app));
    const auth = await tokenDe(app, 'ana');
    const m = await http().post('/matriculas').set('Authorization', auth).send({ turmaId: turma.id }).expect(201);
    expect((await progresso('ana')).obrigatorias.emCurso).toBe(60);

    await http().delete(`/matriculas/${m.body.id}`).set('Authorization', auth).expect(204);
    expect((await progresso('ana')).obrigatorias.emCurso).toBe(0);
  });

  it('regra 13: percentual não passa de 100% e falta nunca é negativa', async () => {
    const curso = await criarCurso(app); // obrigatórias 120
    const aluno = await criarAluno(app, 'ana', curso);
    for (const c of ['OBR100', 'OBR200', 'OBR300']) {
      const d = await criarDisciplina(app, c, 60);
      await vincular(app, curso, d, TipoDisciplina.OBRIGATORIA);
      await registrarHistorico(app, aluno, d, SituacaoHistorico.APROVADO);
    }
    const p = await progresso('ana');
    expect(p.obrigatorias.percentual).toBe(100);
    expect(p.obrigatorias.falta).toBe(0);
  });

  it('aluno que concluiu tudo aparece como concluído', async () => {
    const curso = await criarCurso(app);
    const aluno = await criarAluno(app, 'ana', curso);
    const grupos: [string, number, TipoDisciplina | null][] = [
      ['OBR100', 120, TipoDisciplina.OBRIGATORIA],
      ['PER100', 60, TipoDisciplina.ELETIVA_PERFIL],
      ['LIV100', 30, null],
    ];
    for (const [codigo, ch, tipo] of grupos) {
      const d = await criarDisciplina(app, codigo, ch);
      if (tipo) await vincular(app, curso, d, tipo);
      await registrarHistorico(app, aluno, d, SituacaoHistorico.APROVADO);
    }
    expect(await progresso('ana')).toMatchObject({ faltaTotal: 0, concluido: true });
  });
});