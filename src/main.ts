import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: true,
    credentials: true,
  });

  const config = new DocumentBuilder()
    .setTitle('Recipe Sharing API')
    .setDescription('API documentation for Recipe Sharing Platform')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Paste JWT Access Token from POST /auth/login or /auth/register',
      },
      'access-token',
    )
    .addTag('auth', 'Authentication & session endpoints')
    .addTag('media', 'Cloudinary image upload endpoints')
    .addTag('recipes', 'Recipe management endpoints')
    .addTag('recipe-ingredients', 'Recipe ingredient management endpoints')
    .addTag('recipe-steps', 'Recipe step-by-step & reorder endpoints')
    .addTag('categories', 'Recipe category management endpoints')
    .addTag('tags', 'Recipe tag management endpoints')
    .addTag('users', 'User management endpoints')
    .addTag('bookmarks', 'Personal cookbook / bookmark endpoints')
    .addTag('reviews', 'Recipe ratings & reviews endpoints')
    .addTag('notifications', 'In-app notification endpoints')
    .addTag('analytics', 'Admin dashboard analytics endpoints')
    .addTag('ai', 'Context-aware AI Chef assistant endpoints')
    .build();

  const document = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`Swagger documentation: http://localhost:${port}/api/docs`);
}
await bootstrap();

