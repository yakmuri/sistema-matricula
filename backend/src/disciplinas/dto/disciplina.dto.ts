import { PartialType } from '@nestjs/mapped-types';
import { Transform } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

const CARGAS_HORARIAS = [15, 30, 45, 60, 75, 90, 105, 120];
const aparar = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CriarDisciplinaDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @Matches(/^[A-Z0-9]{3,20}$/, {
    message: 'codigo deve ter de 3 a 20 letras maiúsculas ou dígitos (ex.: IF668)',
  })
  codigo: string;

  @Transform(aparar)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nome: string;

  @IsInt()
  @IsIn(CARGAS_HORARIAS, {
    message: 'cargaHoraria deve ser múltiplo de 15 entre 15 e 120',
  })
  cargaHoraria: number;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  prerequisitoIds?: string[];
}

export class AtualizarDisciplinaDto extends PartialType(CriarDisciplinaDto) {}