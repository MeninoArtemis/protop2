import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './modules/auth/auth.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { HealthModule } from './modules/health/health.module';
import { MaterialConsumptionsModule } from './modules/material-consumptions/material-consumptions.module';
import { MaterialEntriesModule } from './modules/material-entries/material-entries.module';
import { MaterialLossesModule } from './modules/material-losses/material-losses.module';
import { MaterialsModule } from './modules/materials/materials.module';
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
    UsersModule,
    AuthModule,
    MaterialsModule,
    MaterialEntriesModule,
    MaterialConsumptionsModule,
    MaterialLossesModule,
    ProductsModule,
    ProductionsModule,
    SalesModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
