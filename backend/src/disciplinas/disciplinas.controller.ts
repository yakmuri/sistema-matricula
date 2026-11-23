import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../auth/decorators';
import { PaginacaoDto } from '../common/pagination/paginacao';
import { Perfil } from '../usuarios/usuario.entity';
import { DisciplinasService } from './disciplinas.service';
import { AtualizarDisciplinaDto, CriarDisciplinaDto } from './dto/disciplina.dto';

@Roles(Perfil.SECRETARIA)
@Controller('disciplinas')
export class DisciplinasController {
  constructor(private readonly service: DisciplinasService) {}

  @Get()
  listar(@Query() paginacao: PaginacaoDto) {
    return this.service.listar(paginacao);
  }

  @Get(':id')
  buscar(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.buscar(id);
  }

  @Post()
  criar(@Body() dto: CriarDisciplinaDto) {
    return this.service.criar(dto);
  }

  @Patch(':id')
  atualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AtualizarDisciplinaDto) {
    return this.service.atualizar(id, dto);
  }
}