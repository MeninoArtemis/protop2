import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { DomainException } from '../../common/exceptions/domain.exception';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { resolveJwtSecret } from './jwt-secret.util';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || !user.isActive) {
      throw new DomainException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'Invalid email or password.',
      );
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new DomainException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'Invalid email or password.',
      );
    }

    const rawTtl = Number(this.configService.get('SESSION_TTL_SECONDS'));
    const ttlSeconds = Number.isFinite(rawTtl) && rawTtl > 0 ? Math.floor(rawTtl) : 3600;
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    const session = await this.prisma.userSession.create({
      data: {
        userId: user.id,
        expiresAt,
      },
    });

    const accessToken = await this.jwtService.signAsync(
      { sub: user.id, sid: session.id, email: user.email },
      {
        secret: resolveJwtSecret(this.configService),
        expiresIn: ttlSeconds,
      },
    );

    return {
      accessToken,
      expiresAt,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    };
  }

  async me(user: AuthenticatedUser) {
    const session = await this.prisma.userSession.findUnique({
      where: { id: user.sessionId },
    });

    if (!session) {
      throw new DomainException(
        HttpStatus.UNAUTHORIZED,
        'SESSION_EXPIRED',
        'Session expired. Please log in again.',
      );
    }

    return {
      user: {
        id: user.userId,
        name: user.name,
        email: user.email,
      },
      expiresAt: session.expiresAt,
    };
  }

  async logout(sessionId: string) {
    await this.prisma.userSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { message: 'Logged out successfully.' };
  }
}
