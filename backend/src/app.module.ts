import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AuditLogInterceptor } from './common/interceptors/audit-log.interceptor';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { AuthModule } from './modules/auth/auth.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { BackupsModule } from './modules/backups/backups.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ExpensesModule } from './modules/expenses/expenses.module';
import { HealthModule } from './modules/health/health.module';
import { LookupsModule } from './modules/lookups/lookups.module';
import { MaterialConsumptionsModule } from './modules/material-consumptions/material-consumptions.module';
import { MaterialEntriesModule } from './modules/material-entries/material-entries.module';
import { MaterialLossesModule } from './modules/material-losses/material-losses.module';
import { MaterialsModule } from './modules/materials/materials.module';
import { PartnerCreditsModule } from './modules/partner-credits/partner-credits.module';
import { PayablesModule } from './modules/payables/payables.module';
import { ProductionsModule } from './modules/productions/productions.module';
import { ProductsModule } from './modules/products/products.module';
import { SalesModule } from './modules/sales/sales.module';
import { UsersModule } from './modules/users/users.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    HealthModule,
    AuditLogsModule,
    UsersModule,
    AuthModule,
    MaterialsModule,
    MaterialEntriesModule,
    MaterialConsumptionsModule,
    MaterialLossesModule,
    ProductsModule,
    ProductionsModule,
    SalesModule,
    ExpensesModule,
    PartnerCreditsModule,
    PayablesModule,
    LookupsModule,
    DashboardModule,
    BackupsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditLogInterceptor,
    },
  ],
})
export class AppModule {}
