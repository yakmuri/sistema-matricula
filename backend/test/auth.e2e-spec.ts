import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { criarApp, limparBanco } from './helpers/app';
import { criarAluno, criarCurso, criarSecretaria, SENHA, tokenDe } from './helpers/fixtures';

describe('Autenticação e perfis', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await criarApp();
  });
  afterAll(() => app.close());
  beforeEach(async () => {
    await limparBanco(app);
    await criarSecretaria(app);
    await criarAluno(app, 'ana', await criarCurso(app));
  });

  const http = () => request(app.getHttpServer());

  it('login com credenciais corretas devolve token', async () => {
    const res = await http().post('/auth/login').send({ username: 'ana', password: SENHA }).expect(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.usuario).toMatchObject({ username: 'ana', perfil: 'ALUNO' });
  });

  it('senha errada e usuário inexistente têm a mesma resposta', async () => {
    const a = await http().post('/auth/login').send({ username: 'ana', password: 'x' }).expect(401);
    const b = await http().post('/auth/login').send({ username: 'nao-existe', password: 'x' }).expect(401);
    expect(a.body.message).toBe(b.body.message);
  });

  it('não expõe o hash da senha', async () => {
    const auth = await tokenDe(app, 'ana');
    const res = await http().get('/auth/me').set('Authorization', auth).expect(200);
    expect(JSON.stringify(res.body)).not.toMatch(/senha/i);
  });

  it('rota protegida sem token retorna 401', async () => {
    await http().get('/disciplinas').expect(401);
  });

  it('token inválido retorna 401', async () => {
    await http().get('/disciplinas').set('Authorization', 'Bearer lixo').expect(401);
  });

  it('aluno não acessa a área da secretaria (403)', async () => {
    const auth = await tokenDe(app, 'ana');
    await http().get('/disciplinas').set('Authorization', auth).expect(403);
    await http().get('/turmas').set('Authorization', auth).expect(403);
  });

  it('secretaria não acessa a área do aluno (403)', async () => {
    const auth = await tokenDe(app, 'secretaria');
    await http().get('/ofertas').set('Authorization', auth).expect(403);
    await http().get('/progresso').set('Authorization', auth).expect(403);
  });

  it('rejeita campos não declarados no corpo', async () => {
    const res = await http()
      .post('/auth/login')
      .send({ username: 'ana', password: SENHA, perfil: 'SECRETARIA' })
      .expect(400);
    expect(res.body.code).toBe('VALIDACAO');
  });
});