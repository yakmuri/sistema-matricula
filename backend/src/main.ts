import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.use(helmet());
  app.enableCors({ origin: config.get<string>('CORS_ORIGIN') });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,            // descarta campos não declarados no DTO
      forbidNonWhitelisted: true, // e rejeita a requisição se vierem
      transform: true,            // converte tipos (ex.: query string -> number)
    }),
  );

  await app.listen(config.get<number>('PORT') ?? 3000);
}
bootstrap();
