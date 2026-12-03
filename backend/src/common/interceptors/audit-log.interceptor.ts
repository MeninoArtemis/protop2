import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request } from 'express';
import { concatMap, Observable } from 'rxjs';
import { AuthenticatedUser } from '../decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';

type RequestWithUser = Request & { user?: AuthenticatedUser };

function sanitize(value: unknown, key = ''): unknown {
  if (/password|token|secret|authorization/i.test(key)) return '[REDACTED]';
  if (Array.isArray(value)) return value.map(item => sanitize(item));
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([childKey, childValue]) => [
      childKey,
      sanitize(childValue, childKey),
    ]),
  );
}

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditLogInterceptor.name);

  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithUser>();
    const method = request.method.toUpperCase();
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return next.handle();

    const segments = request.path.split('/').filter(Boolean);
    const entity = segments[2] ?? 'unknown';
    if (entity === 'auth' || entity === 'health') return next.handle();
    const action = segments[4] === 'toggle-paid' ? 'toggle-paid' : entity === 'backups'
      ? (segments[3] ?? 'write').replace(/-json$/, '')
      : method === 'POST' ? 'create' : method === 'DELETE' ? 'delete' : 'update';
    const payload = entity === 'backups'
      ? { sections: Object.fromEntries(Object.entries(request.body ?? {}).filter(([, value]) => Array.isArray(value)).map(([key, value]) => [key, (value as unknown[]).length])) }
      : sanitize(request.body ?? {});

    return next.handle().pipe(
      concatMap(async result => {
        const paramId = request.params.id;
        const entityId = (Array.isArray(paramId) ? paramId[0] : paramId)
          || (result && typeof result === 'object' ? (result as { id?: string }).id : undefined);
        await this.prisma.auditLog.create({
          data: {
            actorId: request.user?.userId ?? null,
            action,
            entity,
            entityId: entityId ?? null,
            changes: payload as Prisma.InputJsonValue,
          },
        }).catch(error => {
          this.logger.error(`Could not record ${method} ${request.path}: ${String(error)}`);
        });
        return result;
      }),
    );
  }
}
