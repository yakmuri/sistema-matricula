import { Controller, Get, Query } from '@nestjs/common';
import { Roles, UsuarioAtual } from '../auth/decorators';
import type { UsuarioAutenticado } from '../auth/decorators';
import { PaginacaoDto } from '../common/pagination/paginacao';
import { Perfil } from '../usuarios/usuario.entity';
import { OfertasService } from './ofertas.service';

@Roles(Perfil.ALUNO)
@Controller('ofertas')
export class OfertasController {
  constructor(private readonly service: OfertasService) {}

  @Get()
  listar(@UsuarioAtual() usuario: UsuarioAutenticado, @Query() paginacao: PaginacaoDto) {
    return this.service.listar(usuario.id, paginacao);
  }
}