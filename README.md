# Sistema de Matrícula

Sistema de matrícula com dois perfis: **Secretaria de Graduação** (cadastra disciplinas e professores, abre turmas e define vagas) e **Aluno** (se matricula nas turmas do semestre e acompanha o progresso no curso).

| Camada | Tecnologia |
|---|---|
| Back-end | NestJS 11 (CommonJS), TypeScript, TypeORM |
| Banco de dados | PostgreSQL 16 |
| Front-end | React (em desenvolvimento) |
| Infra | Docker Compose |

> Status: back-end e testes concluídos. Front-end e empacotamento completo em Docker estão em desenvolvimento.

## Como rodar (desenvolvimento)

Pré-requisitos: Node 20+, Docker e Git. (Desenvolvido no WSL 2; mantenha o projeto no sistema de arquivos do Linux, não em `/mnt/c`.)

```bash
git clone https://gitlab.cin.ufpe.br/ycs/sistema-de-matricula.git
cd sistema-matricula

# 1. Banco de dados
docker compose up -d db

# 2. Back-end
cd backend
cp .env.example .env
npm install
npm run migration:run      # cria o schema
npm run seed               # carrega os dados iniciais
npm run start:dev          # http://localhost:3000
```

Verificação: `curl http://localhost:3000/health` deve responder `{"status":"ok"}`.

Se a porta 5432 estiver ocupada (PostgreSQL local), troque o mapeamento no `docker-compose.yml` para `"5433:5432"` e use `DB_PORT=5433` no `.env`.

### Variáveis de ambiente (`backend/.env`)

| Variável | Descrição | Padrão |
|---|---|---|
| `PORT` | Porta da API | `3000` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexão com o PostgreSQL | ver `.env.example` |
| `CORS_ORIGIN` | Origem permitida (front-end) | `http://localhost:5173` |
| `JWT_SECRET` | Segredo de assinatura do JWT | **troque em produção** |
| `JWT_EXPIRES_IN` | Validade do token | `1h` |

### Dados iniciais (seed)

`npm run seed` é idempotente: se já houver dados, não faz nada. Use `npm run seed -- --reset` para recriar tudo (proibido com `NODE_ENV=production`).

| Usuário | Senha | Perfil | Curso |
|---|---|---|---|
| `secretaria` | `secretaria123` | Secretaria | n/a |
| `ana` | `aluno123` | Aluno | Ciência da Computação |
| `bruno` | `aluno123` | Aluno | Ciência da Computação |
| `carla` | `aluno123` | Aluno | Sistemas de Informação |
| `diego` | `aluno123` | Aluno | Sistemas de Informação |

Credenciais apenas para desenvolvimento. Todas as senhas são armazenadas com hash bcrypt.

Cenários que o seed demonstra:

| Aluno | O que demonstra |
|---|---|
| Ana (CC) | Reprovada em IF671 e MA112 (pode repetir); matrículas ativas em IF673 e IF676; IF676 tem 1 vaga e já aparece lotada para os demais |
| Bruno (CC) | Obrigatórias completas; perfil com 165h de 120h exigidas, então o excedente vira eletiva livre e o percentual trava em 100% |
| Carla (SI) | IF670 conta como eletiva de perfil para ela (e como obrigatória para a Ana, de CC) |
| Diego (SI) | Reprovado em IF669, então bloqueado por pré-requisito em IF670, IF671, IF674 e IF675 |

Os dois cursos compartilham disciplinas classificadas de forma diferente (por exemplo IF670 e IF672: obrigatórias em CC, perfil em SI; IF673: perfil em CC, obrigatória em SI).

## Testes

```bash
cd backend

npm test                    # unitários (regras puras)

# e2e: usam um PostgreSQL dedicado e descartável (porta 5434)
docker compose up -d db_test
npm run test:e2e
```

- **Unitários:** classificação de disciplinas, cálculo de progresso (regras 11 a 13), regras de matrícula e detecção de ciclos de pré-requisito.
- **E2E (contra Postgres real):** autenticação e perfis, cadastros (regras 1 a 5), matrícula, cancelamento e isolamento entre alunos (regras 6 a 9), progresso (regras 10 a 13) e pré-requisitos. Incluem testes de **concorrência** (última vaga disputada por vários alunos; requisições simultâneas do mesmo aluno).
- O ambiente de teste aplica as migrations sozinho (`NODE_ENV=test`) e desliga o rate limit.

## API

Base: `http://localhost:3000`. Autenticação por `Authorization: Bearer <token>`. Todas as rotas exigem token, exceto `POST /auth/login` e `GET /health`.

### Autenticação

| Método | Rota | Perfil | Descrição |
|---|---|---|---|
| `POST` | `/auth/login` | público | Corpo `{ username, password }`. Retorna `{ accessToken, expiresIn, usuario }`. Limite de 5 tentativas/min por IP |
| `GET` | `/auth/me` | qualquer | Dados do usuário autenticado |
| `GET` | `/health` | público | Verifica API e banco |

### Secretaria

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/disciplinas?page&pageSize&q` | Lista com busca (código ou nome) e paginação |
| `GET` | `/disciplinas/:id` | Detalhe, com pré-requisitos |
| `POST` | `/disciplinas` | Cria. Corpo `{ codigo, nome, cargaHoraria, prerequisitoIds? }` |
| `PATCH` | `/disciplinas/:id` | Edita qualquer campo, inclusive pré-requisitos |
| `GET` | `/professores?page&pageSize&q` | Lista com busca e paginação |
| `POST` | `/professores` | Cria. Corpo `{ nome, email }` |
| `GET` | `/turmas?page&pageSize&q` | Lista com `vagas`, `ocupadas` e `disponiveis` |
| `GET` | `/turmas/:id` | Detalhe |
| `POST` | `/turmas` | Abre turma. Corpo `{ disciplinaId, professorId, vagas }` |
| `PATCH` | `/turmas/:id` | Altera vagas. Corpo `{ vagas }` |

### Aluno

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/ofertas?page&pageSize&q` | Turmas do semestre com vagas disponíveis, classificação **para o curso do aluno**, pré-requisitos (cumpridos ou não), `podeMatricular` e `motivoBloqueio` |
| `POST` | `/matriculas` | Matricula. Corpo `{ turmaId }` |
| `GET` | `/matriculas` | Matrículas ativas do próprio aluno |
| `DELETE` | `/matriculas/:id` | Cancela (204). A vaga volta para a turma |
| `GET` | `/progresso` | Por grupo (obrigatórias, perfil, livres): `exigida`, `integralizada`, `emCurso`, `falta`, `percentual`; mais `faltaTotal` e `concluido` |

O id do aluno **nunca** vem do corpo ou da URL: é sempre derivado do token.

### Paginação

`page` (padrão 1), `pageSize` (padrão 10, máximo 100) e `q` (busca textual; `%` e `_` são tratados como texto). Resposta:

```json
{ "data": [], "meta": { "page": 1, "pageSize": 10, "total": 0, "totalPages": 0 } }
```

### Formato de erro

Todo erro tem o mesmo formato; o front usa o `code` (estável) para escolher a mensagem:

```json
{ "statusCode": 422, "code": "TURMA_LOTADA", "message": "A turma está lotada", "details": null }
```

| Status | Uso |
|---|---|
| `400` | Validação (`code: VALIDACAO`, com `details` por campo); campos não declarados são rejeitados |
| `401` | Não autenticado, token inválido ou expirado |
| `403` | Perfil sem acesso à rota |
| `404` | Recurso inexistente (matrícula de outro aluno também retorna 404) |
| `409` | Conflito: `CODIGO_DUPLICADO`, `EMAIL_DUPLICADO`, `TURMA_LOTADA`, `MATRICULA_DUPLICADA` |
| `422` | Regra de negócio: `JA_APROVADO`, `PREREQUISITO_PENDENTE`, `VAGAS_ABAIXO_DO_MATRICULADO`, `PREREQUISITO_CICLICO`, `PREREQUISITO_AUTORREFERENCIA`, `PREREQUISITO_INEXISTENTE`, `DISCIPLINA_INEXISTENTE`, `PROFESSOR_INEXISTENTE`, `MATRICULA_JA_CANCELADA` |
| `429` | Limite de requisições |

## Regras de negócio

**Cadastros (Secretaria)**
1. Código da disciplina único (normalizado em maiúsculas).
2. CH da disciplina: múltiplo de 15, entre 15h e 120h (validado na API e por `CHECK` no banco).
3. E-mail do professor único (sem diferenciar maiúsculas).
4. Turma exige disciplina, professor e pelo menos 1 vaga.
5. Vagas só podem ser alteradas para um valor maior ou igual ao número de matriculados (operação com lock na turma).

**Matrícula (Aluno)**
6. Não é possível se matricular em turma lotada.
7. Não é possível se matricular em disciplina já aprovada; reprovadas podem ser cursadas de novo.
8. O aluno cancela as próprias matrículas ativas e a vaga volta para a turma.
9. O aluno só vê e altera as próprias matrículas.

**Progresso**
10. A classificação depende do curso do aluno: obrigatória, eletiva de perfil ou, se a disciplina não está na estrutura do curso, eletiva livre.
11. O excesso de CH de perfil conta como eletiva livre.
12. Só aprovações do histórico contam como integralizadas; matrículas ativas aparecem separadas como CH em curso.
13. O percentual de cada grupo nunca passa de 100% e a CH que falta nunca é negativa.

Decisões adicionais: matrícula ativa duplicada na mesma disciplina (mesmo em outra turma) é bloqueada; rematrícula após cancelamento é permitida; o excesso de obrigatórias é limitado (não transborda); a CH em curso é classificada por grupo com a mesma regra.

## Requisito extra: pré-requisitos entre disciplinas

**O que é:** uma disciplina pode exigir aprovação prévia em outras disciplinas.

**Por que escolhi:** encaixa naturalmente no modelo (disciplina e histórico de aprovações), tem regra de negócio clara e testável, e aparece de forma visível para o aluno (a oferta mostra por que uma turma está bloqueada).

**Regras:**
1. Uma disciplina tem zero ou mais pré-requisitos, definidos pela secretaria no cadastro ou na edição.
2. O aluno só se matricula com **aprovação** em **todos** os pré-requisitos. Reprovação e matrícula ativa (em andamento) não satisfazem.
3. Não pode haver auto-referência nem ciclo, direto ou indireto (A exige B, B exige A). A API recusa com `PREREQUISITO_AUTORREFERENCIA` ou `PREREQUISITO_CICLICO`.
4. Recusa de matrícula: `422 PREREQUISITO_PENDENTE`, com `details.prerequisitosPendentes` listando os códigos que faltam.
5. Nas ofertas, cada turma traz seus pré-requisitos com o indicador `cumprido`, e `podeMatricular: false` com `motivoBloqueio` quando há pendência.

## Decisões de projeto

- **Guard global com `@Public()`:** toda rota é protegida por padrão; esquecer de proteger deixa de ser possível. O acesso por perfil usa `@Roles(...)`.
- **Identidade vinda do token:** nenhuma rota do aluno aceita id de aluno; isso sustenta a regra 9.
- **Schema por migrations** (`synchronize: false`): histórico auditável e sem perda de dados.
- **Integridade no banco além da API:** `CHECK` na CH e nas vagas; índice único parcial `(aluno, disciplina) WHERE situacao = 'ATIVA'` garante unicidade da matrícula ativa mesmo sob concorrência (por isso `matriculas` guarda `disciplina_id`, denormalizado a partir da turma).
- **Concorrência:** matrícula e alteração de vagas usam transação com `SELECT ... FOR UPDATE` na turma, impedindo que duas pessoas ocupem a última vaga.
- **Eletiva livre derivada:** não é gravada; é calculada a partir da estrutura do curso, evitando dado redundante que poderia ficar inconsistente.
- **Segurança básica:** hash bcrypt (e `select: false` no hash), mesma resposta para usuário inexistente e senha errada (com comparação contra hash falso, para não vazar por tempo), rate limit no login, `helmet`, CORS restrito, validação com `whitelist` e `forbidNonWhitelisted`.
- **Regras puras isoladas** (`classificar`, `calcularProgresso`, `avaliarMatricula`, `criaCiclo`): sem dependência de framework, testáveis sem banco.

## Estrutura

```
sistema-matricula/
├── docker-compose.yml        # PostgreSQL (dev) e PostgreSQL de teste
└── backend/
    ├── src/
    │   ├── auth/             # login, JWT, guards e decorators
    │   ├── common/           # erros, paginação, utilitários
    │   ├── cursos/           # curso, estrutura curricular, classificação
    │   ├── disciplinas/  professores/  turmas/  alunos/
    │   ├── matriculas/  ofertas/  progresso/  historico/
    │   └── database/         # data-source, migrations, seed
    └── test/                 # e2e, helpers e fixtures
```

## Próximos passos

- Front-end em React (login, área da Secretaria e área do Aluno responsiva a partir de 360px).
- Dockerfiles e `docker compose up` subindo front, back e banco.