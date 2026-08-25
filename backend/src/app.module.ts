import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AppConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { AuthAppModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { CompaniesModule } from './companies/companies.module.js';
import { ContactsModule } from './contacts/contacts.module.js';
import { DealsModule } from './deals/deals.module.js';
import { TicketsModule } from './tickets/tickets.module.js';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AiOrchestrationModule } from './ai-orchestration/ai-orchestration.module.js';
import { WorkflowEngineModule } from './workflow-engine/workflow-engine.module.js';
import { LeadsModule } from './leads/leads.module.js';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    AuthAppModule,
    UsersModule,
    CompaniesModule,
    ContactsModule,
    DealsModule,
    TicketsModule,
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('REDIS_HOST', 'localhost'),
          port: configService.get<number>('REDIS_PORT', 6379),
        },
      }),
    }),
    AiOrchestrationModule,
    WorkflowEngineModule,
    LeadsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
