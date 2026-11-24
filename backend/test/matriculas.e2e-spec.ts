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

describe('Matrícula do aluno', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await criarApp();
  });
  afterAll(() => app.close());
  beforeEach(() => limparBanco(app));

  const http = () => request(app.getHttpServer());
  const matricular = (auth: string, turmaId: string) =>
    http().post('/matriculas').set('Authorization', auth).send({ turmaId });

  it('matricula e devolve a classificação para o curso do aluno', async () => {
    const curso = await criarCurso(app);
    const d = await criarDisciplina(app, 'AAA100');
    await vincular(app, curso, d, TipoDisciplina.OBRIGATORIA);
    const turma = await criarTurma(app, d, await criarProfessor(app));
    await criarAluno(app, 'ana', curso);

    const res = await matricular(await tokenDe(app, 'ana'), turma.id).expect(201);
    expect(res.body).toMatchObject({ situacao: 'ATIVA', classificacao: 'OBRIGATORIA' });
  });

  it('regra 6: recusa turma lotada', async () => {
    const curso = await criarCurso(app);
    const d = await criarDisciplina(app, 'AAA100');
    const turma = await criarTurma(app, d, await criarProfessor(app), 1);
    await criarAluno(app, 'ana', curso);
    await criarAluno(app, 'bia', curso);

    await matricular(await tokenDe(app, 'ana'), turma.id).expect(201);
    const res = await matricular(await tokenDe(app, 'bia'), turma.id).expect(409);
    expect(res.body.code).toBe('TURMA_LOTADA');
  });

  it('regra 6 sob concorrência: última vaga vai para um só aluno', async () => {
    const curso = await criarCurso(app);
    const d = await criarDisciplina(app, 'AAA100');
    const turma = await criarTurma(app, d, await criarProfessor(app), 1);
    const tokens: string[] = [];
    for (const u of ['u1', 'u2', 'u3', 'u4', 'u5']) {
      await criarAluno(app, u, curso);
      tokens.push(await tokenDe(app, u));
    }

    const respostas = await Promise.all(tokens.map((t) => matricular(t, turma.id)));
    const status = respostas.map((r) => r.status);
    expect(status.filter((s) => s === 201)).toHaveLength(1);
    expect(status.filter((s) => s === 409)).toHaveLength(4);
  });

  it('regra 7: recusa disciplina em que já foi aprovado', async () => {
    const curso = await criarCurso(app);
    const d = await criarDisciplina(app, 'AAA100');
    const turma = await criarTurma(app, d, await criarProfessor(app));
    const aluno = await criarAluno(app, 'ana', curso);
    await registrarHistorico(app, aluno, d, SituacaoHistorico.APROVADO);

    const res = await matricular(await tokenDe(app, 'ana'), turma.id).expect(422);
    expect(res.body.code).toBe('JA_APROVADO');
  });

  it('regra 7: permite cursar de novo disciplina em que foi reprovado', async () => {
    const curso = await criarCurso(app);
    const d = await criarDisciplina(app, 'AAA100');
    const turma = await criarTurma(app, d, await criarProfessor(app));
    const aluno = await criarAluno(app, 'ana', curso);
    await registrarHistorico(app, aluno, d, SituacaoHistorico.REPROVADO);

    await matricular(await tokenDe(app, 'ana'), turma.id).expect(201);
  });

  it('reprovado e depois aprovado continua bloqueado', async () => {
    const curso = await criarCurso(app);
    const d = await criarDisciplina(app, 'AAA100');
    const turma = await criarTurma(app, d, await criarProfessor(app));
    const aluno = await criarAluno(app, 'ana', curso);
    await registrarHistorico(app, aluno, d, SituacaoHistorico.REPROVADO);
    await registrarHistorico(app, aluno, d, SituacaoHistorico.APROVADO);

    await matricular(await tokenDe(app, 'ana'), turma.id).expect(422);
  });

  it('recusa matrícula duplicada na mesma disciplina, mesmo em outra turma', async () => {
    const curso = await criarCurso(app);
    const d = await criarDisciplina(app, 'AAA100');
    const prof = await criarProfessor(app);
    const t1 = await criarTurma(app, d, prof);
    const t2 = await criarTurma(app, d, prof);
    await criarAluno(app, 'ana', curso);
    const auth = await tokenDe(app, 'ana');

    await matricular(auth, t1.id).expect(201);
    const mesma = await matricular(auth, t1.id).expect(409);
    const outra = await matricular(auth, t2.id).expect(409);
    expect(mesma.body.code).toBe('MATRICULA_DUPLICADA');
    expect(outra.body.code).toBe('MATRICULA_DUPLICADA');
  });

  it('duas requisições simultâneas do mesmo aluno geram uma única matrícula', async () => {
    const curso = await criarCurso(app);
    const d = await criarDisciplina(app, 'AAA100');
    const turma = await criarTurma(app, d, await criarProfessor(app));
    await criarAluno(app, 'ana', curso);
    const auth = await tokenDe(app, 'ana');

    const respostas = await Promise.all([matricular(auth, turma.id), matricular(auth, turma.id)]);
    expect(respostas.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('turma inexistente retorna 404 e id malformado retorna 400', async () => {
    const curso = await criarCurso(app);
    await criarAluno(app, 'ana', curso);
    const auth = await tokenDe(app, 'ana');
    await matricular(auth, '00000000-0000-4000-8000-000000000000').expect(404);
    await matricular(auth, 'abc').expect(400);
  });

  describe('regra 8: cancelamento', () => {
    it('cancela e a vaga volta para a turma', async () => {
      const curso = await criarCurso(app);
      const d = await criarDisciplina(app, 'AAA100');
      const turma = await criarTurma(app, d, await criarProfessor(app), 1);
      await criarAluno(app, 'ana', curso);
      await criarAluno(app, 'bia', curso);
      const ana = await tokenDe(app, 'ana');
      const bia = await tokenDe(app, 'bia');

      const m = await matricular(ana, turma.id).expect(201);
      await matricular(bia, turma.id).expect(409);

      await http().delete(`/matriculas/${m.body.id}`).set('Authorization', ana).expect(204);
      await matricular(bia, turma.id).expect(201);

      const lista = await http().get('/matriculas').set('Authorization', ana).expect(200);
      expect(lista.body.data).toEqual([]);
    });

    it('permite rematricular na mesma turma após cancelar', async () => {
      const curso = await criarCurso(app);
      const d = await criarDisciplina(app, 'AAA100');
      const turma = await criarTurma(app, d, await criarProfessor(app));
      await criarAluno(app, 'ana', curso);
      const auth = await tokenDe(app, 'ana');

      const m = await matricular(auth, turma.id).expect(201);
      await http().delete(`/matriculas/${m.body.id}`).set('Authorization', auth).expect(204);
      await matricular(auth, turma.id).expect(201);
    });

    it('cancelar duas vezes retorna 422', async () => {
      const curso = await criarCurso(app);
      const d = await criarDisciplina(app, 'AAA100');
      const turma = await criarTurma(app, d, await criarProfessor(app));
      await criarAluno(app, 'ana', curso);
      const auth = await tokenDe(app, 'ana');

      const m = await matricular(auth, turma.id).expect(201);
      await http().delete(`/matriculas/${m.body.id}`).set('Authorization', auth).expect(204);
      const res = await http().delete(`/matriculas/${m.body.id}`).set('Authorization', auth).expect(422);
      expect(res.body.code).toBe('MATRICULA_JA_CANCELADA');
    });
  });

  describe('regra 9: isolamento entre alunos', () => {
    it('aluno não vê nem cancela matrícula de outro', async () => {
      const curso = await criarCurso(app);
      const d = await criarDisciplina(app, 'AAA100');
      const turma = await criarTurma(app, d, await criarProfessor(app));
      await criarAluno(app, 'ana', curso);
      await criarAluno(app, 'bia', curso);
      const ana = await tokenDe(app, 'ana');
      const bia = await tokenDe(app, 'bia');

      const m = await matricular(ana, turma.id).expect(201);

      const lista = await http().get('/matriculas').set('Authorization', bia).expect(200);
      expect(lista.body.data).toEqual([]);
      await http().delete(`/matriculas/${m.body.id}`).set('Authorization', bia).expect(404);

      const dela = await http().get('/matriculas').set('Authorization', ana).expect(200);
      expect(dela.body.data).toHaveLength(1);
    });

    it('rejeita alunoId enviado no corpo (400)', async () => {
      const curso = await criarCurso(app);
      const d = await criarDisciplina(app, 'AAA100');
      const turma = await criarTurma(app, d, await criarProfessor(app));
      await criarAluno(app, 'ana', curso);
      const bia = await criarAluno(app, 'bia', curso);
      await http()
        .post('/matriculas')
        .set('Authorization', await tokenDe(app, 'ana'))
        .send({ turmaId: turma.id, alunoId: bia.id })
        .expect(400);
    });
  });

  describe('requisito extra: pré-requisitos', () => {
    async function cenario() {
      const curso = await criarCurso(app);
      const base = await criarDisciplina(app, 'BASE100');
      const avancada = await criarDisciplina(app, 'AVAN200', 60, [base]);
      const prof = await criarProfessor(app);
      const turmaAvancada = await criarTurma(app, avancada, prof);
      const aluno = await criarAluno(app, 'ana', curso);
      return { base, turmaAvancada, aluno, auth: await tokenDe(app, 'ana') };
    }

    it('recusa sem aprovação no pré-requisito e informa quais faltam', async () => {
      const { turmaAvancada, auth } = await cenario();
      const res = await matricular(auth, turmaAvancada.id).expect(422);
      expect(res.body.code).toBe('PREREQUISITO_PENDENTE');
      expect(res.body.details.prerequisitosPendentes).toEqual(['BASE100']);
    });

    it('reprovação no pré-requisito não satisfaz', async () => {
      const { turmaAvancada, auth, aluno, base } = await cenario();
      await registrarHistorico(app, aluno, base, SituacaoHistorico.REPROVADO);
      await matricular(auth, turmaAvancada.id).expect(422);
    });

    it('matrícula ativa no pré-requisito não satisfaz', async () => {
      const { turmaAvancada, auth, base } = await cenario();
      const turmaBase = await criarTurma(app, base, await criarProfessor(app, 'outro@univ.edu.br'));
      await matricular(auth, turmaBase.id).expect(201);
      await matricular(auth, turmaAvancada.id).expect(422);
    });

    it('permite com aprovação no pré-requisito', async () => {
      const { turmaAvancada, auth, aluno, base } = await cenario();
      await registrarHistorico(app, aluno, base, SituacaoHistorico.APROVADO);
      await matricular(auth, turmaAvancada.id).expect(201);
    });

    it('exige todos os pré-requisitos', async () => {
      const curso = await criarCurso(app);
      const a = await criarDisciplina(app, 'AAA100');
      const b = await criarDisciplina(app, 'BBB100');
      const c = await criarDisciplina(app, 'CCC100', 60, [a, b]);
      const turma = await criarTurma(app, c, await criarProfessor(app));
      const aluno = await criarAluno(app, 'ana', curso);
      await registrarHistorico(app, aluno, a, SituacaoHistorico.APROVADO);

      const res = await matricular(await tokenDe(app, 'ana'), turma.id).expect(422);
      expect(res.body.details.prerequisitosPendentes).toEqual(['BBB100']);
    });
  });

  describe('ofertas', () => {
    it('mostra classificação por curso, vagas disponíveis e motivo de bloqueio', async () => {
      const cc = await criarCurso(app, 'CC');
      const si = await criarCurso(app, 'SI');
      const d = await criarDisciplina(app, 'AAA100');
      const livre = await criarDisciplina(app, 'LLL100');
      await vincular(app, cc, d, TipoDisciplina.OBRIGATORIA);
      await vincular(app, si, d, TipoDisciplina.ELETIVA_PERFIL);
      const prof = await criarProfessor(app);
      await criarTurma(app, d, prof, 5);
      await criarTurma(app, livre, prof, 1);
      const ana = await criarAluno(app, 'ana', cc);
      await criarAluno(app, 'sara', si);
      await criarAluno(app, 'bia', cc);
      await registrarHistorico(app, ana, livre, SituacaoHistorico.APROVADO);

      const ofertas = async (u: string) =>
        (await http().get('/ofertas').set('Authorization', await tokenDe(app, u)).expect(200)).body
          .data as any[];
      const porCodigo = (lista: any[], c: string) => lista.find((o) => o.disciplina.codigo === c);

      const daAna = await ofertas('ana');
      const daSara = await ofertas('sara');
      expect(porCodigo(daAna, 'AAA100').classificacao).toBe('OBRIGATORIA');
      expect(porCodigo(daSara, 'AAA100').classificacao).toBe('ELETIVA_PERFIL');
      expect(porCodigo(daAna, 'LLL100')).toMatchObject({
        classificacao: 'ELETIVA_LIVRE',
        podeMatricular: false,
        motivoBloqueio: 'JA_APROVADO',
      });

      // Sara ocupa a única vaga de LLL100; para a Bia a turma aparece lotada
      const turmaLivre = porCodigo(daSara, 'LLL100');
      await matricular(await tokenDe(app, 'sara'), turmaLivre.id).expect(201);
      const daBia = await ofertas('bia');
      expect(porCodigo(daBia, 'LLL100')).toMatchObject({
        disponiveis: 0,
        motivoBloqueio: 'TURMA_LOTADA',
      });
    });

    it('busca e paginação', async () => {
      const curso = await criarCurso(app);
      const prof = await criarProfessor(app);
      for (const c of ['AAA100', 'AAA200', 'AAA300', 'BBB100']) {
        await criarTurma(app, await criarDisciplina(app, c), prof);
      }
      await criarAluno(app, 'ana', curso);
      const auth = await tokenDe(app, 'ana');

      const res = await http().get('/ofertas?q=aaa&pageSize=2&page=2').set('Authorization', auth).expect(200);
      expect(res.body.meta).toMatchObject({ total: 3, totalPages: 2 });
      expect(res.body.data).toHaveLength(1);
    });
  });
});