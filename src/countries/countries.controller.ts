import * as fs from 'fs';
import * as path from 'path';
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { CountriesService } from './countries.service';
import { GetCountriesQueryDto } from './dto/get-countries-query.dto';
import { Response } from 'express';

@Controller('countries')
export class CountriesController {
  constructor(private readonly countriesService: CountriesService) {}

  @Get()
  getAll(@Query() query: GetCountriesQueryDto) {
    return this.countriesService.getCountries(query);
  }

  @Get('image')
  getSummaryImage(): StreamableFile {
    console.log('✅ Image route hit!');
    const filePath = path.resolve('cache/summary.png');
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Summary image not found');
    }
    const file = fs.createReadStream(filePath);
    return new StreamableFile(file, { type: 'image/png' });
  }

  @Get('test')
  test() {
    console.log('✅ Test route hit!');
    return 'Test OK';
  }

  @Get(':name')
  getSingleCountry(@Param('name') name: string) {
    return this.countriesService.getCountryByName(name);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshAll() {
    await this.countriesService.refreshAll();
    return { status: 'ok', refreshed: new Date().toISOString() };
  }

  @Delete(':name')
  @HttpCode(204)
  deleteCountry(@Param('name') name: string) {
    return this.countriesService.removeCountryFromDB(name);
  }
}
