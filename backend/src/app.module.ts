import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AppConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { AuthAppModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [AppConfigModule, DatabaseModule, AuthAppModule, UsersModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
