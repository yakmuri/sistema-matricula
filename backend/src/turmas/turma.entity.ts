import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Disciplina } from '../disciplinas/disciplina.entity';
import { Professor } from '../professores/professor.entity';

@Entity('turmas')
@Check('CK_turmas_vagas_minimas', '"vagas" >= 1')
export class Turma {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'disciplina_id', type: 'uuid' })
  disciplinaId: string;

  @Column({ name: 'professor_id', type: 'uuid' })
  professorId: string;

  @Column({ type: 'int' })
  vagas: number;

  @ManyToOne(() => Disciplina, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'disciplina_id' })
  disciplina: Disciplina;

  @ManyToOne(() => Professor, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'professor_id' })
  professor: Professor;
}
