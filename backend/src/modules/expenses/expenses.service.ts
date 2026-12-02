import { HttpStatus, Injectable } from '@nestjs/common';
import { Expense, Prisma } from '@prisma/client';
import { DomainException } from '../../common/exceptions/domain.exception';
import { formatIsoDate, parseIsoDate, round2, toNum } from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ExpenseQueryDto } from './dto/expense-query.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  private toResponse(expense: Expense) {
    return {
      id: expense.id,
      date: formatIsoDate(expense.date),
      kind: expense.kind,
      category: expense.category,
      description: expense.description,
      amount: round2(toNum(expense.amount)),
      isPaid: expense.isPaid,
      dueDate: formatIsoDate(expense.dueDate),
      createdById: expense.createdById,
      createdAt: expense.createdAt,
      updatedAt: expense.updatedAt,
    };
  }

  async findAll(query: ExpenseQueryDto) {
    const trimmed = query.search?.trim();
    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.from) dateFilter.gte = parseIsoDate(query.from);
    if (query.to) dateFilter.lte = parseIsoDate(query.to);

    const expenses = await this.prisma.expense.findMany({
      where: {
        ...(query.from || query.to ? { date: dateFilter } : {}),
        ...(query.kind ? { kind: query.kind } : {}),
        ...(trimmed
          ? {
              OR: [
                { category: { contains: trimmed, mode: 'insensitive' } },
                { description: { contains: trimmed, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });

    return expenses.map((expense) => this.toResponse(expense));
  }

  async create(dto: CreateExpenseDto, userId: string) {
    const isPaid = dto.isPaid ?? true;
    const dueDate = isPaid ? null : dto.dueDate ? parseIsoDate(dto.dueDate) : null;

    const created = await this.prisma.expense.create({
      data: {
        date: parseIsoDate(dto.date),
        kind: dto.kind,
        category: dto.category.trim(),
        description: dto.description.trim(),
        amount: round2(dto.amount),
        isPaid,
        dueDate,
        createdById: userId,
      },
    });

    return this.toResponse(created);
  }

  async update(id: string, dto: UpdateExpenseDto) {
    const existing = await this.prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(HttpStatus.NOT_FOUND, 'EXPENSE_NOT_FOUND', 'Expense not found.');
    }

    const nextIsPaid = dto.isPaid ?? existing.isPaid;
    let nextDueDate: Date | null | undefined;
    if (nextIsPaid) {
      nextDueDate = null;
    } else if (dto.dueDate !== undefined) {
      nextDueDate = dto.dueDate ? parseIsoDate(dto.dueDate) : null;
    }

    const updated = await this.prisma.expense.update({
      where: { id },
      data: {
        ...(dto.date !== undefined ? { date: parseIsoDate(dto.date) } : {}),
        ...(dto.kind !== undefined ? { kind: dto.kind } : {}),
        ...(dto.category !== undefined ? { category: dto.category.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
        ...(dto.amount !== undefined ? { amount: round2(dto.amount) } : {}),
        ...(dto.isPaid !== undefined ? { isPaid: nextIsPaid } : {}),
        ...(nextDueDate !== undefined ? { dueDate: nextDueDate } : {}),
      },
    });

    return this.toResponse(updated);
  }

  async togglePaid(id: string) {
    const existing = await this.prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(HttpStatus.NOT_FOUND, 'EXPENSE_NOT_FOUND', 'Expense not found.');
    }

    const nextIsPaid = !existing.isPaid;
    const updated = await this.prisma.expense.update({
      where: { id },
      data: {
        isPaid: nextIsPaid,
        dueDate: nextIsPaid ? null : existing.dueDate,
      },
    });

    return this.toResponse(updated);
  }

  async remove(id: string) {
    const existing = await this.prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(HttpStatus.NOT_FOUND, 'EXPENSE_NOT_FOUND', 'Expense not found.');
    }

    await this.prisma.expense.delete({ where: { id } });
    return { deleted: true, id };
  }
}
