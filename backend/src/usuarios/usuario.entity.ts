import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export enum Perfil {
  SECRETARIA = 'SECRETARIA',
  ALUNO = 'ALUNO',
}

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 50 })
  username: string;

  // select:false: o hash nunca vem em consultas comuns; o login o pede explicitamente.
  @Column({ name: 'senha_hash', select: false })
  senhaHash: string;

  @Column({ type: 'enum', enum: Perfil })
  perfil: Perfil;
}
