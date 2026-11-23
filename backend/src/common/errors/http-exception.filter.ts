import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

const CODIGOS_POR_STATUS: Record<number, string> = {
  400: 'REQUISICAO_INVALIDA',
  401: 'NAO_AUTENTICADO',
  403: 'ACESSO_NEGADO',
  404: 'NAO_ENCONTRADO',
  409: 'CONFLITO',
  422: 'REGRA_DE_NEGOCIO',
  429: 'MUITAS_REQUISICOES',
};

// Todo erro da API sai neste formato:
// { statusCode, code, message, details? }
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const obj = typeof body === 'string' ? { message: body } : (body as Record<string, any>);

      // Erros do ValidationPipe chegam com message: string[]
      const ehValidacao = Array.isArray(obj.message);
      return res.status(status).json({
        statusCode: status,
        code: obj.code ?? (ehValidacao ? 'VALIDACAO' : CODIGOS_POR_STATUS[status] ?? 'ERRO'),
        message: ehValidacao ? 'Dados inválidos' : obj.message ?? exception.message,
        details: ehValidacao ? obj.message : obj.details,
      });
    }

    // Violação de unicidade no Postgres (código 23505): vira 409 em vez de 500.
    if (exception instanceof QueryFailedError && (exception as any).driverError?.code === '23505') {
      return res.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        code: 'CONFLITO',
        message: 'Já existe um registro com estes dados',
      });
    }

    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'ERRO_INTERNO',
      message: 'Erro interno do servidor',
    });
  }
}