import { HttpException, HttpStatus } from '@nestjs/common';

// Exceção para recusas por regra de negócio. O `code` é estável e o front
// usa ele para escolher a mensagem; o `message` é legível por humanos.
export class RegraDeNegocioException extends HttpException {
  constructor(
    public readonly code: string,
    message: string,
    status: HttpStatus = HttpStatus.UNPROCESSABLE_ENTITY,
    public readonly details?: unknown,
  ) {
    super({ code, message, details }, status);
  }
}