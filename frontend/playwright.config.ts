import { defineConfig, devices } from '@playwright/test';

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://factory:factory_test_password@localhost:5433/factory_mvp_test?schema=public';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3100',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command:
        'npx prisma migrate deploy && npm run prisma:seed && npm run build && node dist/main',
      cwd: '../backend',
      url: 'http://localhost:3101/api/v1/health',
      timeout: 120_000,
      reuseExistingServer: false,
      env: {
        ...process.env,
        NODE_ENV: 'development',
        PORT: '3101',
        DATABASE_URL: TEST_DATABASE_URL,
        JWT_SECRET: 'e2e-test-jwt-secret-with-at-least-32-chars',
        SESSION_TTL_SECONDS: '3600',
        INITIAL_ADMIN_NAME: 'Factory Admin',
        INITIAL_ADMIN_EMAIL: 'admin@factory.local',
        INITIAL_ADMIN_PASSWORD: 'ChangeMe123!',
        CORS_ORIGIN: 'http://localhost:3100',
        SWAGGER_ENABLED: 'false',
      },
    },
    {
      command: 'npx next dev --port 3100',
      url: 'http://localhost:3100/login',
      timeout: 120_000,
      reuseExistingServer: false,
      env: {
        ...process.env,
        BACKEND_API_URL: 'http://localhost:3101/api/v1',
      },
    },
  ],
});
