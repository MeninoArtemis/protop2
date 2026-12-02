import { INestApplication, ValidationPipe } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ProductionLoginRateLimitMiddleware } from './common/middleware/production-login-rate-limit.middleware';

function parseCorsOrigins(rawOrigin?: string): string | string[] {
  const isProd = process.env.NODE_ENV === 'production';
  if (isProd && !rawOrigin?.trim()) {
    throw new Error('CORS_ORIGIN must be configured in production.');
  }

  const origins = (rawOrigin || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (isProd) {
    if (origins.length === 0) {
      throw new Error('CORS_ORIGIN must contain at least one HTTPS origin in production.');
    }
    for (const origin of origins) {
      let parsed: URL;
      try {
        parsed = new URL(origin);
      } catch {
        throw new Error('CORS_ORIGIN must contain valid HTTPS origins in production.');
      }
      if (parsed.protocol !== 'https:' || parsed.origin !== origin) {
        throw new Error('CORS_ORIGIN must contain HTTPS origins without paths in production.');
      }
    }
  }

  return origins.length <= 1 ? (origins[0] ?? 'http://localhost:3000') : origins;
}

export function configureApp(app: INestApplication): void {
  const isProd = process.env.NODE_ENV === 'production';
  const httpAdapter = app.getHttpAdapter();
  if (httpAdapter.getType() === 'express') {
    const expressApp = httpAdapter.getInstance();
    expressApp.disable('x-powered-by');
    if (isProd) {
      const proxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 1);
      if (!Number.isInteger(proxyHops) || proxyHops < 1) {
        throw new Error('TRUST_PROXY_HOPS must be a positive integer in production.');
      }
      expressApp.set('trust proxy', proxyHops);
    }
  }

  if (isProd) {
    app.use(ProductionLoginRateLimitMiddleware.handle);
  }

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (isProd) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  app.enableCors({
    origin: parseCorsOrigins(process.env.CORS_ORIGIN),
    credentials: true,
  });
}
