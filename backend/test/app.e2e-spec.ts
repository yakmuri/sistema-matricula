import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { criarApp } from './helpers/app';

describe('Health (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await criarApp();
  });
  afterAll(() => app.close());

  it('GET /health retorna ok', () =>
    request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' }));
});