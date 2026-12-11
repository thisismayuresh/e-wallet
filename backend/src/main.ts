import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from '@/app.module';
import { configureSwagger } from '@/config/swagger.config';

async function bootstrap(): Promise<void> {
  const application = await NestFactory.create(AppModule);
  const configService = application.get(ConfigService);
  const corsOrigins = configService
    .getOrThrow<string>('CORS_ORIGIN')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  const httpAdapter = application.getHttpAdapter().getInstance();
  httpAdapter.set('trust proxy', 1);

  application.setGlobalPrefix('api/v1');
  application.enableCors({
    origin: corsOrigins,
    credentials: true,
  });
  application.use(helmet());
  application.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: false,
      },
    }),
  );
  application.enableShutdownHooks();

  configureSwagger(application);

  const port = configService.getOrThrow<number>('PORT');
  await application.listen(port);

  console.log(`e-wallet API listening on http://localhost:${port}/api/v1`);
  console.log(`Swagger documentation at http://localhost:${port}/api/docs`);
}

bootstrap().catch((error: unknown) => {
  console.error('e-wallet API failed to start.', error);
  process.exitCode = 1;
});
