import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Perfil } from '../usuarios/usuario.entity';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const ROLES_KEY = 'roles';
export const Roles = (...perfis: Perfil[]) => SetMetadata(ROLES_KEY, perfis);

export interface UsuarioAutenticado {
  id: string;
  perfil: Perfil;
}

// Entrega o usuário do token. É a única fonte confiável de "quem está chamando".
export const UsuarioAtual = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): UsuarioAutenticado =>
    ctx.switchToHttp().getRequest().user,
);