import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { compare, hashSync } from 'bcryptjs';
import { Repository } from 'typeorm';
import { Usuario } from '../usuarios/usuario.entity';
import { LoginDto } from './dto/login.dto';

// Hash descartável: comparado quando o usuário não existe, para o tempo de
// resposta não denunciar se o username é válido.
const HASH_FALSO = hashSync('senha-que-nunca-sera-usada', 10);

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Usuario) private readonly usuarios: Repository<Usuario>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login({ username, password }: LoginDto) {
    // senhaHash tem select:false, então é pedido explicitamente aqui.
    const usuario = await this.usuarios
      .createQueryBuilder('u')
      .addSelect('u.senhaHash')
      .where('u.username = :username', { username })
      .getOne();

    const senhaConfere = await compare(password, usuario?.senhaHash ?? HASH_FALSO);
    if (!usuario || !senhaConfere) {
      throw new UnauthorizedException('Usuário ou senha inválidos');
    }

    const accessToken = await this.jwt.signAsync({ sub: usuario.id, perfil: usuario.perfil });
    return {
      accessToken,
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '1h'),
      usuario: { id: usuario.id, username: usuario.username, perfil: usuario.perfil },
    };
  }

  async perfilDe(usuarioId: string) {
    const usuario = await this.usuarios.findOneByOrFail({ id: usuarioId });
    return { id: usuario.id, username: usuario.username, perfil: usuario.perfil };
  }
}