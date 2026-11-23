import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Disciplina } from '../disciplinas/disciplina.entity';
import { Curso } from './curso.entity';

export enum TipoDisciplina {
  OBRIGATORIA = 'OBRIGATORIA',
  ELETIVA_PERFIL = 'ELETIVA_PERFIL',
}

@Entity('estrutura_curricular')
export class EstruturaCurricular {
  @PrimaryColumn({ name: 'curso_id', type: 'uuid' })
  cursoId: string;

  @PrimaryColumn({ name: 'disciplina_id', type: 'uuid' })
  disciplinaId: string;

  @Column({ type: 'enum', enum: TipoDisciplina })
  tipo: TipoDisciplina;

  @ManyToOne(() => Curso, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'curso_id' })
  curso: Curso;

  @ManyToOne(() => Disciplina, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'disciplina_id' })
  disciplina: Disciplina;
}
