import { IsOptional, IsIn, IsString } from 'class-validator';

export class GetCountriesQueryDto {
  @IsOptional()
  @IsString()
  region?: string;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsIn(['gdp_desc', 'gdp_asc'])
  sort?: 'gdp_desc' | 'gdp_asc';
}
