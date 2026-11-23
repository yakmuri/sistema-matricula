import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Perfil } from '../usuarios/usuario.entity';
import { ROLES_KEY } from './decorators';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const exigidos = this.reflector.getAllAndOverride<Perfil[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!exigidos?.length) return true; // sem @Roles: basta estar autenticado

    const { user } = context.switchToHttp().getRequest();
    if (!user || !exigidos.includes(user.perfil)) {
      throw new ForbiddenException('Você não tem acesso a este recurso');
    }
    return true;
  }
}