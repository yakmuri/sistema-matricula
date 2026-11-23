import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Aluno } from '../alunos/aluno.entity';
import { Disciplina } from '../disciplinas/disciplina.entity';

export enum SituacaoHistorico {
  APROVADO = 'APROVADO',
  REPROVADO = 'REPROVADO',
}

// Sem unicidade em (aluno, disciplina): quem reprova pode cursar de novo e ser aprovado.
@Entity('historico_disciplinas')
@Index('IDX_historico_aluno', ['alunoId'])
export class HistoricoDisciplina {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'aluno_id', type: 'uuid' })
  alunoId: string;

  @Column({ name: 'disciplina_id', type: 'uuid' })
  disciplinaId: string;

  @Column({ type: 'enum', enum: SituacaoHistorico })
  situacao: SituacaoHistorico;

  @ManyToOne(() => Aluno, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'aluno_id' })
  aluno: Aluno;

  @ManyToOne(() => Disciplina, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'disciplina_id' })
  disciplina: Disciplina;
}
