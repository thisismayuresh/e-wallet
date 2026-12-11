import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function configureSwagger(application: INestApplication): void {
  const documentConfig = new DocumentBuilder()
    .setTitle('e-wallet Wallet API')
    .setDescription(
      [
        'Multi-currency digital wallet API with JWT authentication, atomic ledger transactions,',
        'daily limits, fraud detection and per-user rate limiting.',
        '',
        'All successful responses are wrapped in `{ success, data, timestamp }`.',
        'Authenticated routes require a Bearer access token.',
      ].join(' '),
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Paste the access token returned by /auth/login.',
      },
      'access-token',
    )
    .addTag('Auth', 'Registration, login and the authenticated profile')
    .addTag('Wallet', 'Wallet balance, recipient lookup and limits')
    .addTag('Transactions', 'Funding, transfers, withdrawals and ledger history')
    .addTag('Exchange rates', 'Supported currencies and USD reference rates')
    .addTag('Health', 'Service and database readiness')
    .build();

  const openApiDocument = SwaggerModule.createDocument(
    application,
    documentConfig,
  );

  SwaggerModule.setup('api/docs', application, openApiDocument, {
    customSiteTitle: 'e-wallet API Docs',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'list',
    },
  });
}
