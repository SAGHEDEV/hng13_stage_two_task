import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import axios from 'axios';
import { GetCountriesQueryDto } from './dto/get-countries-query.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { generateSummaryImage, handleErrorMessages } from 'util/uitl';

export interface Country {
  name: string;
  capital: string | null;
  region: string | null;
  population: number;
  currency_code: string | null;
  exchange_rate: number | null;
  estimated_gdp: number | null;
  flag_url: string | null;
  last_refreshed_at: string;
}

@Injectable()
export class CountriesService {
  constructor(private readonly prisma: PrismaService) {}
  async refreshAll() {
    const BATCH_SIZE = 10;
    try {
      //get all countries
      const { data: countries_data } = await axios.get(
        'https://restcountries.com/v2/all?fields=name,capital,region,population,flag,currencies',
        {
          timeout: 10000,
        },
      );

      console.log('Countries gotten');

      // get all rates
      let rates: Record<string, number>;
      try {
        const ratesResponse = await axios.get(
          'https://open.er-api.com/v6/latest/USD',
          { timeout: 10000 },
        );
        rates = ratesResponse.data.rates;

        console.log('Rates gotten');
        //create a record for all countries
        const preparedRecords: Country[] = [];

        for (const c of countries_data) {
          const currency = c.currencies?.[0]?.code || null;
          const rate = currency ? rates[currency] : null;

          let estimated_gdp: number | null = null;

          if (!currency) {
            estimated_gdp = 0;
          } else if (rate) {
            const multiplier =
              Math.floor(Math.random() * (2000 - 1000 + 1)) + 1000;
            estimated_gdp = (c.population * multiplier) / rate;
          }

          preparedRecords.push({
            name: c.name,
            capital: c.capital || null,
            region: c.region || null,
            population: c.population,
            currency_code: currency,
            exchange_rate: rate || null,
            estimated_gdp,
            flag_url: c.flag || null,
            last_refreshed_at: new Date().toISOString(),
          });
        }
        console.log('Recorsd gotten');

        // Refactor the database interaction block
        const countryNames = preparedRecords.map((data) => data.name);

        // 1. Find all countries that already exist in the database with a single query
        const existingCountries = await this.prisma.country.findMany({
          where: { name: { in: countryNames } },
          select: { name: true },
        });
        const existingNames = new Set(existingCountries.map((c) => c.name));

        // 2. Separate the records into new and existing countries
        const recordsToCreate = preparedRecords.filter(
          (data) => !existingNames.has(data.name),
        );
        const recordsToUpdate = preparedRecords.filter((data) =>
          existingNames.has(data.name),
        );

        // 3. Perform a single bulk insert for new countries
        if (recordsToCreate.length > 0) {
          await this.prisma.country.createMany({
            data: recordsToCreate,
            skipDuplicates: true, // In case of concurrent inserts
          });
        }

        // 4. Update existing countries in batches
        // Prisma's updateMany only works for records with the *same* update data.
        // So, we still loop, but only for the updates, and use batches to avoid overwhelming the database.
        for (let i = 0; i < recordsToUpdate.length; i += BATCH_SIZE) {
          const chunk = recordsToUpdate.slice(i, i + BATCH_SIZE);
          await Promise.all(
            chunk.map((data) =>
              this.prisma.country.update({
                where: { name: data.name },
                data: data,
              }),
            ),
          );
        }

        await generateSummaryImage({
          totalCountries: countries_data.length,
          topCountries: preparedRecords
            .map((c) => ({
              ...c,
              estimated_gdp: c.estimated_gdp ?? 0, // default nulls to 0
            }))
            .sort((a, b) => b.estimated_gdp - a.estimated_gdp)
            .slice(0, 5),
          timestamp: new Date().toISOString(),
        });
      } catch (error: unknown) {
        handleErrorMessages(error);
        throw new ServiceUnavailableException({
          error: 'External data source unavailable',
          details: 'Could not fetch data from Exchange Rates API',
        });
      }
    } catch (error: unknown) {
      handleErrorMessages(error);
      throw new ServiceUnavailableException({
        error: 'External data source unavailable',
        details: 'Could not fetch data from Countries API',
      });
    }
  }
  getCountries(query: GetCountriesQueryDto) {
    const { region, currency, sort } = query;

    const result = this.prisma.country.findMany({
      where: {
        ...(region ? { region } : {}),
        ...(currency ? { currency_code: currency } : {}),
      },
      orderBy: sort
        ? {
            estimated_gdp: sort === 'gdp_desc' ? 'desc' : 'asc',
          }
        : undefined,
    });

    return result;
  }
  async getCountryByName(country_name: string) {
    const result = await this.prisma.country.findUnique({
      where: {
        name: country_name,
      },
    });

    if (!result) {
      throw new NotFoundException(
        `Country with name "${country_name}" was not found`,
      );
    }

    return result;
  }
  async removeCountryFromDB(country_name: string) {
    await this.prisma.country.delete({
      where: {
        name: country_name,
      },
    });
  }
}
