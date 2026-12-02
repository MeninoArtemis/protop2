import { HttpStatus, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { DomainException } from '../../common/exceptions/domain.exception';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.user.findMany({
      select: USER_SELECT,
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new DomainException(
        HttpStatus.CONFLICT,
        'EMAIL_ALREADY_EXISTS',
        'A user with this email already exists.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    return this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email,
        passwordHash,
        isActive: true,
      },
      select: USER_SELECT,
    });
  }

  async update(id: string, dto: UpdateUserDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { id } });
      if (!existing) {
        throw new DomainException(HttpStatus.NOT_FOUND, 'USER_NOT_FOUND', 'User not found.');
      }

      const data: { name?: string; passwordHash?: string; isActive?: boolean } = {};
      if (dto.name !== undefined) {
        data.name = dto.name.trim();
      }
      if (dto.password !== undefined) {
        data.passwordHash = await bcrypt.hash(dto.password, 12);
      }
      if (dto.isActive !== undefined) {
        data.isActive = dto.isActive;
      }

      const updated = await tx.user.update({
        where: { id },
        data,
        select: USER_SELECT,
      });

      if (dto.isActive === false || dto.password !== undefined) {
        await tx.userSession.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return updated;
    });
  }
}
