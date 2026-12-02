import { NextFunction, Request, Response } from 'express';

const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 5;
const attemptsByIp = new Map<string, { count: number; resetAt: number }>();
let requestsSinceCleanup = 0;

export class ProductionLoginRateLimitMiddleware {
  static handle(req: Request, res: Response, next: NextFunction): void {
    if (req.method !== 'POST' || req.path !== '/api/v1/auth/login') {
      next();
      return;
    }

    const now = Date.now();
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const current = attemptsByIp.get(ip);
    const bucket = !current || current.resetAt <= now
      ? { count: 0, resetAt: now + WINDOW_MS }
      : current;

    bucket.count += 1;
    attemptsByIp.set(ip, bucket);

    requestsSinceCleanup += 1;
    if (requestsSinceCleanup >= 1000) {
      for (const [key, value] of attemptsByIp) {
        if (value.resetAt <= now) attemptsByIp.delete(key);
      }
      requestsSinceCleanup = 0;
    }

    if (bucket.count > MAX_ATTEMPTS) {
      res.setHeader('Retry-After', Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)));
      res.status(429).json({
        statusCode: 429,
        code: 'LOGIN_RATE_LIMITED',
        message: 'Too many login attempts. Please try again later.',
        timestamp: new Date(now).toISOString(),
        path: req.originalUrl,
      });
      return;
    }

    next();
  }
}
