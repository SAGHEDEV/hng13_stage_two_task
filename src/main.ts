import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';
import { ValidationPipe } from '@nestjs/common';
// import { AllExceptionsFilter } from './all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      errorHttpStatusCode: 422,
    }),
  );

  const prismaService = app.get(PrismaService);

  await prismaService.$connect(); // 👈 if no TS error and no runtime error → you’re golden
  console.log('✅ Database connection test successful');

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
