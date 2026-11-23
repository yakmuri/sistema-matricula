import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Aluno } from '../alunos/aluno.entity';
import { Disciplina } from '../disciplinas/disciplina.entity';
import { Turma } from '../turmas/turma.entity';

export enum SituacaoMatricula {
  ATIVA = 'ATIVA',
  CANCELADA = 'CANCELADA',
}

// Um aluno só pode ter uma matrícula ATIVA por disciplina (em qualquer turma).
// Cancelada não entra no índice, então rematricular é permitido.
@Entity('matriculas')
@Index('UQ_matriculas_ativa_aluno_disciplina', ['alunoId', 'disciplinaId'], {
  unique: true,
  where: `"situacao" = 'ATIVA'`,
})
@Index('IDX_matriculas_turma', ['turmaId'])
export class Matricula {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'aluno_id', type: 'uuid' })
  alunoId: string;

  @Column({ name: 'turma_id', type: 'uuid' })
  turmaId: string;

  // Denormalizado a partir da turma, para permitir o índice único acima.
  @Column({ name: 'disciplina_id', type: 'uuid' })
  disciplinaId: string;

  @Column({
    type: 'enum',
    enum: SituacaoMatricula,
    default: SituacaoMatricula.ATIVA,
  })
  situacao: SituacaoMatricula;

  @CreateDateColumn({ name: 'criada_em', type: 'timestamptz' })
  criadaEm: Date;

  @Column({ name: 'cancelada_em', type: 'timestamptz', nullable: true })
  canceladaEm: Date | null;

  @ManyToOne(() => Aluno, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'aluno_id' })
  aluno: Aluno;

  @ManyToOne(() => Turma, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'turma_id' })
  turma: Turma;

  @ManyToOne(() => Disciplina, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'disciplina_id' })
  disciplina: Disciplina;
}
