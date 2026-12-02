import { ConfigService } from '@nestjs/config';

const PLACEHOLDER_SECRET = 'replace-with-strong-32-char-secret-in-production';
const DEV_FALLBACK_SECRET = 'dev-fallback-secret';

/**
 * Resolves the JWT signing secret and enforces a strong secret in production.
 */
export function resolveJwtSecret(configService: ConfigService): string {
  const secret = configService.get<string>('JWT_SECRET')?.trim();
  const isProd = configService.get<string>('NODE_ENV') === 'production';

  if (isProd) {
    if (!secret || secret.length < 32 || secret === PLACEHOLDER_SECRET || secret === DEV_FALLBACK_SECRET) {
      throw new Error(
        'JWT_SECRET must be configured with a strong secret (minimum 32 characters) in production.',
      );
    }
    return secret;
  }

  return secret || DEV_FALLBACK_SECRET;
}
