import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { PrismaService } from '../../../prisma/prisma.service';
import { resolveJwtSecret } from '../jwt-secret.util';

interface JwtPayload {
  sub: string;
  sid: string;
  email: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers?.authorization as string | undefined;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new DomainException(
        HttpStatus.UNAUTHORIZED,
        'MISSING_TOKEN',
        'Access token is required.',
      );
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new DomainException(
        HttpStatus.UNAUTHORIZED,
        'MISSING_TOKEN',
        'Access token is required.',
      );
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: resolveJwtSecret(this.configService),
      });
    } catch {
      throw new DomainException(
        HttpStatus.UNAUTHORIZED,
        'SESSION_EXPIRED',
        'Session expired or token is invalid. Please log in again.',
      );
    }

    if (!payload?.sid) {
      throw new DomainException(
        HttpStatus.UNAUTHORIZED,
        'SESSION_EXPIRED',
        'Session expired or token is invalid. Please log in again.',
      );
    }

    const session = await this.prisma.userSession.findUnique({
      where: { id: payload.sid },
      include: { user: true },
    });

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date() ||
      !session.user.isActive
    ) {
      throw new DomainException(
        HttpStatus.UNAUTHORIZED,
        'SESSION_EXPIRED',
        'Session expired. Please log in again.',
      );
    }

    const authenticatedUser: AuthenticatedUser = {
      userId: session.user.id,
      sessionId: session.id,
      email: session.user.email,
      name: session.user.name,
    };
    request.user = authenticatedUser;

    return true;
  }
}
