import { IsUUID } from 'class-validator';

export class CriarMatriculaDto {
  @IsUUID('all')
  turmaId: string;
}