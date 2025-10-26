import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly prismaService: PrismaService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('test-db')
  async testDb() {
    try {
      const countries = await this.prismaService.country.findMany();
      return {
        message: '✅ DB connection works!',
        data: countries,
      };
    } catch (error) {
      console.error('❌ Error fetching countries:', error);
      return { message: 'DB error occurred' };
    }
  }
}
