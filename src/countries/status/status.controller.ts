import { Controller, Get } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Controller()
export class StatusController {
  constructor(private readonly prisma: PrismaService) {}
  @Get('status')
  async getStatus() {
    const total_countries = await this.prisma.country.count();
    const latestData = await this.prisma.country.findFirst({
      orderBy: {
        last_refreshed_at: 'desc',
      },
    });
    const last_refreshed_at = latestData?.last_refreshed_at;
    return {
      total_countries,
      last_refreshed_at,
    };
  }
}
