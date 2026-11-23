import { MigrationInterface, QueryRunner } from "typeorm";

export class Inicial1795438483019 implements MigrationInterface {
    name = 'Inicial1795438483019'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "cursos" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying(100) NOT NULL, "ch_obrigatoria" integer NOT NULL, "ch_perfil" integer NOT NULL, "ch_livre" integer NOT NULL, CONSTRAINT "UQ_f23d6e8497907316bd782d7aab9" UNIQUE ("nome"), CONSTRAINT "CK_cursos_ch_nao_negativa" CHECK ("ch_obrigatoria" >= 0 AND "ch_perfil" >= 0 AND "ch_livre" >= 0), CONSTRAINT "PK_391c5a635ef6b4bd0a46cb75653" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."usuarios_perfil_enum" AS ENUM('SECRETARIA', 'ALUNO')`);
        await queryRunner.query(`CREATE TABLE "usuarios" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "username" character varying(50) NOT NULL, "senha_hash" character varying NOT NULL, "perfil" "public"."usuarios_perfil_enum" NOT NULL, CONSTRAINT "UQ_9f78cfde576fc28f279e2b7a9cb" UNIQUE ("username"), CONSTRAINT "PK_d7281c63c176e152e4c531594a8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "alunos" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying(150) NOT NULL, "usuario_id" uuid NOT NULL, "curso_id" uuid NOT NULL, CONSTRAINT "REL_cc801e8cdad758153842dd41cf" UNIQUE ("usuario_id"), CONSTRAINT "PK_0090f2d8573e71e8e4e274db905" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "disciplinas" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "codigo" character varying(20) NOT NULL, "nome" character varying(150) NOT NULL, "carga_horaria" integer NOT NULL, CONSTRAINT "UQ_d1f19500f053e15bc28b9c71282" UNIQUE ("codigo"), CONSTRAINT "CK_disciplinas_carga_horaria" CHECK ("carga_horaria" BETWEEN 15 AND 120 AND "carga_horaria" % 15 = 0), CONSTRAINT "PK_63ac31213d82b3a8e99c1a6c4a3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."estrutura_curricular_tipo_enum" AS ENUM('OBRIGATORIA', 'ELETIVA_PERFIL')`);
        await queryRunner.query(`CREATE TABLE "estrutura_curricular" ("curso_id" uuid NOT NULL, "disciplina_id" uuid NOT NULL, "tipo" "public"."estrutura_curricular_tipo_enum" NOT NULL, CONSTRAINT "PK_21309d4ae7ae3ae332b28cec644" PRIMARY KEY ("curso_id", "disciplina_id"))`);
        await queryRunner.query(`CREATE TYPE "public"."historico_disciplinas_situacao_enum" AS ENUM('APROVADO', 'REPROVADO')`);
        await queryRunner.query(`CREATE TABLE "historico_disciplinas" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "aluno_id" uuid NOT NULL, "disciplina_id" uuid NOT NULL, "situacao" "public"."historico_disciplinas_situacao_enum" NOT NULL, CONSTRAINT "PK_818c23129ed3b2d67d7187fc202" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_historico_aluno" ON "historico_disciplinas"  ("aluno_id") `);
        await queryRunner.query(`CREATE TABLE "professores" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying(150) NOT NULL, "email" character varying(150) NOT NULL, CONSTRAINT "UQ_76a82651a6958ac3aa201750229" UNIQUE ("email"), CONSTRAINT "PK_13f01466be85817b29ed8abf74f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "turmas" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "disciplina_id" uuid NOT NULL, "professor_id" uuid NOT NULL, "vagas" integer NOT NULL, CONSTRAINT "CK_turmas_vagas_minimas" CHECK ("vagas" >= 1), CONSTRAINT "PK_dc45a711f2b6358996a1ab1be6f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."matriculas_situacao_enum" AS ENUM('ATIVA', 'CANCELADA')`);
        await queryRunner.query(`CREATE TABLE "matriculas" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "aluno_id" uuid NOT NULL, "turma_id" uuid NOT NULL, "disciplina_id" uuid NOT NULL, "situacao" "public"."matriculas_situacao_enum" NOT NULL DEFAULT 'ATIVA', "criada_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "cancelada_em" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_4426123ba70495e947e719693b6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_matriculas_turma" ON "matriculas"  ("turma_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_matriculas_ativa_aluno_disciplina" ON "matriculas"  ("aluno_id", "disciplina_id") WHERE "situacao" = 'ATIVA'`);
        await queryRunner.query(`CREATE TABLE "disciplina_prerequisitos" ("disciplina_id" uuid NOT NULL, "prerequisito_id" uuid NOT NULL, CONSTRAINT "PK_a8ae69be083d8e1b50fa6ab7f07" PRIMARY KEY ("disciplina_id", "prerequisito_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_b40762272c57663879040a4daa" ON "disciplina_prerequisitos"  ("disciplina_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_10e69f7d871388864db18ccf77" ON "disciplina_prerequisitos"  ("prerequisito_id") `);
        await queryRunner.query(`ALTER TABLE "alunos" ADD CONSTRAINT "FK_cc801e8cdad758153842dd41cf5" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "alunos" ADD CONSTRAINT "FK_5ee187f1ff222b8b3e1c7de2437" FOREIGN KEY ("curso_id") REFERENCES "cursos"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "estrutura_curricular" ADD CONSTRAINT "FK_ca669cafca32cbf244486cf91a2" FOREIGN KEY ("curso_id") REFERENCES "cursos"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "estrutura_curricular" ADD CONSTRAINT "FK_e232d3fb03e4acdf016a13bbd5f" FOREIGN KEY ("disciplina_id") REFERENCES "disciplinas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "historico_disciplinas" ADD CONSTRAINT "FK_1edf5eecb3a5634ba556ed3502b" FOREIGN KEY ("aluno_id") REFERENCES "alunos"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "historico_disciplinas" ADD CONSTRAINT "FK_86a4ddbcc501118a9fba359d57f" FOREIGN KEY ("disciplina_id") REFERENCES "disciplinas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "turmas" ADD CONSTRAINT "FK_0e7df9e1ea09e463dd86801f86c" FOREIGN KEY ("disciplina_id") REFERENCES "disciplinas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "turmas" ADD CONSTRAINT "FK_90e9525a1623c783fdf46805f90" FOREIGN KEY ("professor_id") REFERENCES "professores"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "matriculas" ADD CONSTRAINT "FK_e5ef6cd1ffd137626b677735d5d" FOREIGN KEY ("aluno_id") REFERENCES "alunos"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "matriculas" ADD CONSTRAINT "FK_3f74236ffa6ce634d308ecdfc89" FOREIGN KEY ("turma_id") REFERENCES "turmas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "matriculas" ADD CONSTRAINT "FK_48c7801489cab03137105c8a16e" FOREIGN KEY ("disciplina_id") REFERENCES "disciplinas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "disciplina_prerequisitos" ADD CONSTRAINT "FK_b40762272c57663879040a4daa0" FOREIGN KEY ("disciplina_id") REFERENCES "disciplinas"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "disciplina_prerequisitos" ADD CONSTRAINT "FK_10e69f7d871388864db18ccf770" FOREIGN KEY ("prerequisito_id") REFERENCES "disciplinas"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "disciplina_prerequisitos" DROP CONSTRAINT "FK_10e69f7d871388864db18ccf770"`);
        await queryRunner.query(`ALTER TABLE "disciplina_prerequisitos" DROP CONSTRAINT "FK_b40762272c57663879040a4daa0"`);
        await queryRunner.query(`ALTER TABLE "matriculas" DROP CONSTRAINT "FK_48c7801489cab03137105c8a16e"`);
        await queryRunner.query(`ALTER TABLE "matriculas" DROP CONSTRAINT "FK_3f74236ffa6ce634d308ecdfc89"`);
        await queryRunner.query(`ALTER TABLE "matriculas" DROP CONSTRAINT "FK_e5ef6cd1ffd137626b677735d5d"`);
        await queryRunner.query(`ALTER TABLE "turmas" DROP CONSTRAINT "FK_90e9525a1623c783fdf46805f90"`);
        await queryRunner.query(`ALTER TABLE "turmas" DROP CONSTRAINT "FK_0e7df9e1ea09e463dd86801f86c"`);
        await queryRunner.query(`ALTER TABLE "historico_disciplinas" DROP CONSTRAINT "FK_86a4ddbcc501118a9fba359d57f"`);
        await queryRunner.query(`ALTER TABLE "historico_disciplinas" DROP CONSTRAINT "FK_1edf5eecb3a5634ba556ed3502b"`);
        await queryRunner.query(`ALTER TABLE "estrutura_curricular" DROP CONSTRAINT "FK_e232d3fb03e4acdf016a13bbd5f"`);
        await queryRunner.query(`ALTER TABLE "estrutura_curricular" DROP CONSTRAINT "FK_ca669cafca32cbf244486cf91a2"`);
        await queryRunner.query(`ALTER TABLE "alunos" DROP CONSTRAINT "FK_5ee187f1ff222b8b3e1c7de2437"`);
        await queryRunner.query(`ALTER TABLE "alunos" DROP CONSTRAINT "FK_cc801e8cdad758153842dd41cf5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_10e69f7d871388864db18ccf77"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b40762272c57663879040a4daa"`);
        await queryRunner.query(`DROP TABLE "disciplina_prerequisitos"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_matriculas_ativa_aluno_disciplina"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_matriculas_turma"`);
        await queryRunner.query(`DROP TABLE "matriculas"`);
        await queryRunner.query(`DROP TYPE "public"."matriculas_situacao_enum"`);
        await queryRunner.query(`DROP TABLE "turmas"`);
        await queryRunner.query(`DROP TABLE "professores"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_historico_aluno"`);
        await queryRunner.query(`DROP TABLE "historico_disciplinas"`);
        await queryRunner.query(`DROP TYPE "public"."historico_disciplinas_situacao_enum"`);
        await queryRunner.query(`DROP TABLE "estrutura_curricular"`);
        await queryRunner.query(`DROP TYPE "public"."estrutura_curricular_tipo_enum"`);
        await queryRunner.query(`DROP TABLE "disciplinas"`);
        await queryRunner.query(`DROP TABLE "alunos"`);
        await queryRunner.query(`DROP TABLE "usuarios"`);
        await queryRunner.query(`DROP TYPE "public"."usuarios_perfil_enum"`);
        await queryRunner.query(`DROP TABLE "cursos"`);
    }

}
