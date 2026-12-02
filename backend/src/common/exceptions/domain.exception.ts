import { HttpException, HttpStatus } from '@nestjs/common';

export class DomainException extends HttpException {
  constructor(
    statusCode: HttpStatus,
    public readonly code: string,
    message: string,
  ) {
    super({ statusCode, code, message }, statusCode);
  }
}
