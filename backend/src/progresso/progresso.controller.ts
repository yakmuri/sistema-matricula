import { Controller, Get } from '@nestjs/common';
import { Roles, UsuarioAtual } from '../auth/decorators';
import type { UsuarioAutenticado } from '../auth/decorators';
import { Perfil } from '../usuarios/usuario.entity';
import { ProgressoService } from './progresso.service';

@Roles(Perfil.ALUNO)
@Controller('progresso')
export class ProgressoController {
  constructor(private readonly service: ProgressoService) {}

  @Get()
  obter(@UsuarioAtual() usuario: UsuarioAutenticado) {
    return this.service.obter(usuario.id);
  }
}