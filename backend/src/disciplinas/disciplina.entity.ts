import {
  Check,
  Column,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('disciplinas')
@Check(
  'CK_disciplinas_carga_horaria',
  '"carga_horaria" BETWEEN 15 AND 120 AND "carga_horaria" % 15 = 0',
)
export class Disciplina {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 20 })
  codigo: string;

  @Column({ length: 150 })
  nome: string;

  @Column({ name: 'carga_horaria', type: 'int' })
  cargaHoraria: number;

  // Requisito extra: pré-requisitos entre disciplinas.
  @ManyToMany(() => Disciplina)
  @JoinTable({
    name: 'disciplina_prerequisitos',
    joinColumn: { name: 'disciplina_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'prerequisito_id', referencedColumnName: 'id' },
  })
  prerequisitos: Disciplina[];
}
