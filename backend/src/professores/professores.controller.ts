import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Roles } from '../auth/decorators';
import { PaginacaoDto } from '../common/pagination/paginacao';
import { Perfil } from '../usuarios/usuario.entity';
import { CriarProfessorDto } from './dto/professor.dto';
import { ProfessoresService } from './professores.service';

@Roles(Perfil.SECRETARIA)
@Controller('professores')
export class ProfessoresController {
  constructor(private readonly service: ProfessoresService) {}

  @Get()
  listar(@Query() paginacao: PaginacaoDto) {
    return this.service.listar(paginacao);
  }

  @Post()
  criar(@Body() dto: CriarProfessorDto) {
    return this.service.criar(dto);
  }
}