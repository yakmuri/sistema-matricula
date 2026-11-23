import { IsInt, IsUUID, Max, Min } from 'class-validator';

export class CriarTurmaDto {
  @IsUUID('all')
  disciplinaId: string;

  @IsUUID('all')
  professorId: string;

  @IsInt()
  @Min(1)
  @Max(10000)
  vagas: number;
}

export class AtualizarVagasDto {
  @IsInt()
  @Min(1)
  @Max(10000)
  vagas: number;
}