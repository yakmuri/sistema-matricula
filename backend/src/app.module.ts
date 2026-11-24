import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthModule } from './health/health.module';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { AllExceptionsFilter } from './common/errors/http-exception.filter';
import { DisciplinasModule } from './disciplinas/disciplinas.module';
import { ProfessoresModule } from './professores/professores.module';
import { TurmasModule } from './turmas/turmas.module';
import { MatriculasModule } from './matriculas/matriculas.module';
import { OfertasModule } from './ofertas/ofertas.module';
import { ProgressoModule } from './progresso/progresso.module';

@Module({
  imports: [
  ConfigModule.forRoot({ isGlobal: true }),
  TypeOrmModule.forRootAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    type: 'postgres',
    host: config.get<string>('DB_HOST'),
    port: Number(config.get('DB_PORT')),
    username: config.get<string>('DB_USER'),
    password: config.get<string>('DB_PASSWORD'),
    database: config.get<string>('DB_NAME'),
    entities: [__dirname + '/**/*.entity.{ts,js}'],
    migrations: [__dirname + '/database/migrations/*.{ts,js}'],
    migrationsRun: process.env.NODE_ENV === 'test', // aplica o schema no banco de teste
    synchronize: false,
  }),
  }),
  ThrottlerModule.forRoot([
  process.env.NODE_ENV === 'test'
    ? { ttl: 60_000, limit: 100_000 }
    : { ttl: 60_000, limit: 100 },
  ]),
  AuthModule,
  DisciplinasModule,
  ProfessoresModule,
  TurmasModule,
  OfertasModule,
  MatriculasModule,
  ProgressoModule,
  HealthModule,
  ],
   providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    // A ordem importa: throttle -> autenticação -> perfil.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
