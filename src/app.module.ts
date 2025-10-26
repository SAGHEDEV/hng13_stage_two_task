import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';
import { CountriesModule } from './countries/countries.module';
import { StatusController } from './countries/status/status.controller';

@Module({
  // imports: [PrismaService],
  controllers: [AppController, StatusController],
  providers: [AppService, PrismaService],
  imports: [CountriesModule],
})
export class AppModule {}
