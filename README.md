# Sistema de Matrícula

Sistema de matrícula com dois perfis: **Secretaria de Graduação** (cadastra disciplinas e professores, abre turmas e define vagas) e **Aluno** (se matricula nas turmas do semestre e acompanha o progresso no curso).

| Camada | Tecnologia |
|---|---|
| Back-end | NestJS 11 (CommonJS), TypeScript, TypeORM |
| Banco de dados | PostgreSQL 16 |
| Front-end | React 19, TypeScript, Vite, React Router, TanStack Query |
| Infra | Docker Compose |

> Status: back-end, testes e front-end (Secretaria e Aluno) concluídos. O empacotamento completo em Docker (`docker compose up` subindo tudo) está em desenvolvimento.

> Status: back-end, testes, front-end (Secretaria e Aluno) e empacotamento em Docker concluídos.

## Como rodar com Docker (um comando)

Pré-requisito: Docker.

```bash
git clone ttps://gitlab.cin.ufpe.br/ycs/sistema-de-matricula.git
cd sistema-matricula
docker compose up -d --build
```

Sobe PostgreSQL, API (que aplica as migrations e carrega os dados iniciais na primeira execução) e front-end.

| Serviço | URL |
|---|---|
| Front-end | http://localhost:5173 |
| API | http://localhost:3000 |

Usuários de teste na seção "Dados iniciais". Para recomeçar do zero: `docker compose down -v && docker compose up -d --build`.

Variáveis opcionais (shell ou arquivo `.env` na raiz): `JWT_SECRET` (troque fora de desenvolvimento) e `RUN_SEED=false` para não carregar os dados iniciais. A URL da API usada pelo front é embutida no build (`VITE_API_URL`, argumento em `docker-compose.yml`).

## Como rodar (desenvolvimento)

Pré-requisitos: Node 20.19+, Docker e Git. (Desenvolvido no WSL 2; mantenha o projeto no sistema de arquivos do Linux, não em `/mnt/c`.)

```bash
git clone https://gitlab.cin.ufpe.br/ycs/sistema-de-matricula.git
cd sistema-matricula

# 1. Banco de dados
docker compose up -d db

# 2. Back-end (http://localhost:3000)
cd backend
cp .env.example .env
npm install
npm run migration:run      # cria o schema
npm run seed               # carrega os dados iniciais
npm run start:dev

# 3. Front-end (http://localhost:5173), em outro terminal
cd frontend
cp .env.example .env
npm install
npm run dev
```

Acesse **http://localhost:5173** (use exatamente `localhost`: o CORS do back-end libera essa origem).

Verificação do back-end: `curl http://localhost:3000/health` deve responder `{"status":"ok"}`.

Se a porta 5432 estiver ocupada (PostgreSQL local), troque o mapeamento no `docker-compose.yml` para `"5433:5432"` e use `DB_PORT=5433` no `backend/.env`.

### Variáveis de ambiente

**`backend/.env`**

| Variável | Descrição | Padrão |
|---|---|---|
| `PORT` | Porta da API | `3000` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexão com o PostgreSQL | ver `.env.example` |
| `CORS_ORIGIN` | Origem(ns) permitida(s) do front, separadas por vírgula | `http://localhost:5173` |
| `JWT_SECRET` | Segredo de assinatura do JWT | **troque em produção** |
| `JWT_EXPIRES_IN` | Validade do token | `1h` |

**`frontend/.env`**

| Variável | Descrição | Padrão |
|---|---|---|
| `VITE_API_URL` | URL base da API | `http://localhost:3000` |

O Vite só lê o `.env` ao iniciar: reinicie o `npm run dev` após alterá-lo.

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

## Front-end

### Telas

| Perfil | Rota | Conteúdo |
|---|---|---|
| Todos | `/login` | Login com usuário e senha |
| Secretaria | `/secretaria/disciplinas` | Listagem com busca e paginação, cadastro e edição (inclui pré-requisitos) |
| Secretaria | `/secretaria/professores` | Listagem com busca e paginação e cadastro |
| Secretaria | `/secretaria/turmas` | Listagem com vagas ocupadas/totais e situação, abertura de turma e alteração de vagas |
| Aluno | `/aluno/ofertas` | Turmas do semestre com busca e paginação. Cada cartão mostra vagas disponíveis, se a disciplina é obrigatória, eletiva de perfil ou eletiva livre **para aquele aluno**, pré-requisitos (cumpridos ou pendentes) e o botão de matrícula (desabilitado, com o motivo, quando não é possível) |
| Aluno | `/aluno/matriculas` | Matrículas ativas, com cancelamento (pede confirmação) |
| Aluno | `/aluno/progresso` | Para cada grupo (obrigatórias, eletivas de perfil, eletivas livres): CH exigida, integralizada, em curso e quanto falta, com barra de progresso |

Depois do login, cada perfil vai para a sua área. Um perfil que acessa a área do outro é redirecionado para a própria. A área da Secretaria é pensada para desktop (menu lateral, tabelas); a do Aluno é mobile first, com abas inferiores e cartões, e funciona a partir de 360px de largura.

### Comportamento da interface

- **Busca e página na URL:** `?q=...&page=...`. Recarregar a página ou compartilhar o link preserva o estado; mudar a busca volta para a página 1; o botão voltar do navegador funciona. Vale para todas as listagens (disciplinas, professores, turmas e ofertas).
- **Estados tratados em toda lista:** carregamento, lista vazia (com orientação), busca sem resultado (com botão "Limpar busca"), página inexistente (com atalho para a primeira) e falha de comunicação (com botão "Tentar novamente"). Minhas matrículas e Progresso tratam os mesmos estados.
- **Recusas de regra de negócio:** o front traduz o `code` do erro da API em mensagens claras (turma lotada, já aprovado, pré-requisitos pendentes com a lista de disciplinas que faltam, e-mail duplicado, vagas abaixo do número de matriculados, dependência circular entre pré-requisitos etc.).
- **Dados sempre coerentes:** após matricular ou cancelar, as listas de ofertas e de matrículas e o progresso são recarregados, mesmo quando a ação é recusada (por exemplo, se a turma lotou enquanto o aluno olhava a tela).
- **Sessão expirada:** o token tem a validade verificada ao carregar; qualquer resposta `401` da API limpa a sessão e leva ao login com o aviso "Sua sessão expirou".
- **Formulários em modal** (`<dialog>` nativo), com validação no cliente (CH, código, vagas) além da validação do servidor, e botões desabilitados durante o envio.
- **Seleção de disciplina, professor e pré-requisitos** com busca no servidor, sem carregar todos os registros.
- **Acessibilidade e toque:** alvos de toque de no mínimo 44px, barras de progresso com `role="progressbar"`, estados anunciados por `aria-live`.

### Decisões de projeto (front-end)

- **TanStack Query** para estado do servidor: cache, estados de carregamento e erro, retentativa só em falha de rede ou erro 5xx, e invalidação das consultas afetadas após cada mutação.
- **Estado da lista na URL** (hook `useListaUrl`), sem estado duplicado em memória.
- **Camada `api/`** isolada dos componentes: cliente HTTP único (injeta o token, normaliza erros em `ApiError`, trata 401), um módulo por recurso e um mapa de códigos de erro para mensagens.
- **Proteção de rotas por perfil** em um único componente (`RequireRole`), usado como rota-layout.
- **Componentes reutilizáveis** (`ResultadoLista`, `CampoBusca`, `Paginacao`, `Modal`, `ConfirmarModal`, `SeletorBusca`, `ClassificacaoSelo`, `Feedback`), de modo que cada tela só descreve seu conteúdo.
- **A decisão de "pode matricular" vem do servidor** (`podeMatricular` e `motivoBloqueio`): o front não reimplementa regras de negócio, só as exibe. A API continua validando tudo na hora da matrícula.
- **Sessão em `localStorage`:** simples e suficiente para o escopo. O custo é a exposição a XSS; a alternativa seria cookie `HttpOnly` com CSRF, o que exigiria mudanças no back-end.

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

Front-end: `npm run build` e `npm run lint` em `frontend/`.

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
5. Nas ofertas, cada turma traz seus pré-requisitos com o indicador `cumprido`, e `podeMatricular: false` com `motivoBloqueio` quando há pendência. No front, os pré-requisitos aparecem como etiquetas (cumprido ✓ ou pendente) e o botão de matrícula fica desabilitado com o motivo.

## Decisões de projeto (back-end)

- **Guard global com `@Public()`:** toda rota é protegida por padrão; esquecer de proteger deixa de ser possível. O acesso por perfil usa `@Roles(...)`.
- **Identidade vinda do token:** nenhuma rota do aluno aceita id de aluno; isso sustenta a regra 9.
- **Schema por migrations** (`synchronize: false`): histórico auditável e sem perda de dados.
- **Integridade no banco além da API:** `CHECK` na CH e nas vagas; índice único parcial `(aluno, disciplina) WHERE situacao = 'ATIVA'` garante unicidade da matrícula ativa mesmo sob concorrência (por isso `matriculas` guarda `disciplina_id`, denormalizado a partir da turma).
- **Concorrência:** matrícula e alteração de vagas usam transação com `SELECT ... FOR UPDATE` na turma, impedindo que duas pessoas ocupem a última vaga.
- **Eletiva livre derivada:** não é gravada; é calculada a partir da estrutura do curso, evitando dado redundante que poderia ficar inconsistente.
- **Segurança básica:** hash bcrypt (e `select: false` no hash), mesma resposta para usuário inexistente e senha errada (com comparação contra hash falso, para não vazar por tempo), rate limit no login, `helmet`, CORS restrito, validação com `whitelist` e `forbidNonWhitelisted`.
- **Regras puras isoladas** (`classificar`, `calcularProgresso`, `avaliarMatricula`, `criaCiclo`): sem dependência de framework, testáveis sem banco.
- **Nest 11 em CommonJS:** o Nest 12 é distribuído apenas como ESM, o que exigiria migrar todo o projeto e a ferramenta de testes; o 11 atende a todos os requisitos sem essa complexidade.

## Estrutura

```
sistema-matricula/
├── docker-compose.yml        # PostgreSQL (dev) e PostgreSQL de teste
├── backend/
│   ├── src/
│   │   ├── auth/             # login, JWT, guards e decorators
│   │   ├── common/           # erros, paginação, utilitários
│   │   ├── cursos/           # curso, estrutura curricular, classificação
│   │   ├── disciplinas/  professores/  turmas/  alunos/
│   │   ├── matriculas/  ofertas/  progresso/  historico/
│   │   └── database/         # data-source, migrations, seed
│   └── test/                 # e2e, helpers e fixtures
└── frontend/
    └── src/
        ├── api/              # cliente HTTP, sessão, erros e um módulo por recurso
        ├── auth/             # contexto de autenticação e proteção por perfil
        ├── components/       # lista, busca, paginação, modais, seletor, feedback
        ├── hooks/            # estado da lista na URL, debounce, avisos
        ├── layouts/          # Secretaria (menu lateral) e Aluno (abas inferiores)
        └── pages/
            ├── secretaria/   # disciplinas, professores e turmas
            └── aluno/        # ofertas, matrículas e progresso
```

## Próximos passos

- Dockerfiles e `docker compose up` subindo front, back (com migrations e seed) e banco.