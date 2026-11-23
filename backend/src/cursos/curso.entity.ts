import { Check, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('cursos')
@Check(
  'CK_cursos_ch_nao_negativa',
  '"ch_obrigatoria" >= 0 AND "ch_perfil" >= 0 AND "ch_livre" >= 0',
)
export class Curso {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 100 })
  nome: string;

  // CH mínima exigida em cada grupo para concluir o curso.
  @Column({ name: 'ch_obrigatoria', type: 'int' })
  chObrigatoria: number;

  @Column({ name: 'ch_perfil', type: 'int' })
  chPerfil: number;

  @Column({ name: 'ch_livre', type: 'int' })
  chLivre: number;
}
