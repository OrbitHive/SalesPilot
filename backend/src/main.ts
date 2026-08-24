import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter.js';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  // Body parser disabled — required for Better Auth to handle raw request bodies
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
  });

  // CORS
  const configService = app.get(ConfigService);
  const origins = configService.get<string[]>('cors.origins') || ['http://localhost:3000'];

  app.enableCors({
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  });

  // Global validation pipe — strips unknown properties, transforms types
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global Prisma exception filter
  app.useGlobalFilters(new PrismaExceptionFilter());

  const port = configService.get<number>('port') || 3001;
  await app.listen(port);

  logger.log(`SalesPilot API running on http://localhost:${port}`);
  logger.log(`Better Auth handler at http://localhost:${port}/api/auth/*`);
}

void bootstrap();
