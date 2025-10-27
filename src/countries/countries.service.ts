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
    try {
      //get all countries
      const { data: countries_data } = await axios.get(
        'https://restcountries.com/v2/all?fields=name,capital,region,population,flag,currencies',
        {
          timeout: 10000,
        },
      );

      // get all rates
      let rates: Record<string, number>;
      try {
        const ratesResponse = await axios.get(
          'https://open.er-api.com/v6/latest/USD',
          { timeout: 10000 },
        );
        rates = ratesResponse.data.rates;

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

        //insert record to database
        await Promise.all(
          preparedRecords.map((data) =>
            this.prisma.country.upsert({
              where: { name: data.name },
              update: {
                capital: data.capital,
                region: data.region,
                population: data.population,
                currency_code: data.currency_code ?? null,
                exchange_rate: data.exchange_rate ?? null,
                estimated_gdp: data.estimated_gdp,
                flag_url: data.flag_url,
                last_refreshed_at: new Date(data.last_refreshed_at),
              },
              create: {
                name: data.name,
                capital: data.capital,
                region: data.region,
                population: data.population,
                currency_code: data.currency_code ?? null,
                exchange_rate: data.exchange_rate ?? null,
                estimated_gdp: data.estimated_gdp,
                flag_url: data.flag_url,
                last_refreshed_at: new Date(data.last_refreshed_at),
              },
            }),
          ),
        );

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
  getCountryByName(country_name: string) {
    const result = this.prisma.country.findUnique({
      where: {
        name: country_name,
      },
    });
    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    if (!result) {
      throw new NotFoundException(
        `Country with name "${country_name}" was not found`,
      );
    }
    return result;
  }
  removeCountryFromDB(country_name: string) {
    this.prisma.country.delete({
      where: {
        name: country_name,
      },
    });
  }
}
