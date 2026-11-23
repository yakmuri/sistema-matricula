import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { Roles, UsuarioAtual } from '../auth/decorators';
import type { UsuarioAutenticado } from '../auth/decorators';
import { Perfil } from '../usuarios/usuario.entity';
import { CriarMatriculaDto } from './dto/criar-matricula.dto';
import { MatriculasService } from './matriculas.service';

@Roles(Perfil.ALUNO)
@Controller('matriculas')
export class MatriculasController {
  constructor(private readonly service: MatriculasService) {}

  @Get()
  listar(@UsuarioAtual() usuario: UsuarioAutenticado) {
    return this.service.listarAtivas(usuario.id);
  }

  @Post()
  criar(@UsuarioAtual() usuario: UsuarioAutenticado, @Body() dto: CriarMatriculaDto) {
    return this.service.matricular(usuario.id, dto.turmaId);
  }

  @Delete(':id')
  @HttpCode(204)
  async cancelar(
    @UsuarioAtual() usuario: UsuarioAutenticado,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.service.cancelar(usuario.id, id);
  }
}