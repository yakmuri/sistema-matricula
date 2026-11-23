import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../auth/decorators';
import { PaginacaoDto } from '../common/pagination/paginacao';
import { Perfil } from '../usuarios/usuario.entity';
import { AtualizarVagasDto, CriarTurmaDto } from './dto/turma.dto';
import { TurmasService } from './turmas.service';

@Roles(Perfil.SECRETARIA)
@Controller('turmas')
export class TurmasController {
  constructor(private readonly service: TurmasService) {}

  @Get()
  listar(@Query() paginacao: PaginacaoDto) {
    return this.service.listar(paginacao);
  }

  @Get(':id')
  buscar(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.buscar(id);
  }

  @Post()
  criar(@Body() dto: CriarTurmaDto) {
    return this.service.criar(dto);
  }

  @Patch(':id')
  atualizarVagas(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AtualizarVagasDto) {
    return this.service.atualizarVagas(id, dto.vagas);
  }
}