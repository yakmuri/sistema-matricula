import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { Public, UsuarioAtual } from './decorators';
import type { UsuarioAutenticado } from './decorators';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // 5 tentativas por minuto por IP: freia força bruta.
  @Public()
  @Throttle({ default: { limit: process.env.NODE_ENV === 'test' ? 100_000 : 5, ttl: 60_000 } })
  @HttpCode(200)
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me')
  me(@UsuarioAtual() usuario: UsuarioAutenticado) {
    return this.auth.perfilDe(usuario.id);
  }
}