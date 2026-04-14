import {
  IsArray, IsBoolean, IsInt, IsOptional, IsString, Min, MinLength,
} from 'class-validator';

export class UpsertSearchDto {
  @IsString() @MinLength(1)
  name!: string;

  @IsOptional() @IsString() brand?: string;
  @IsOptional() @IsString() model?: string;
  @IsOptional() @IsString() version?: string;

  @IsOptional() @IsInt() @Min(1900) yearMin?: number;
  @IsOptional() @IsInt() yearMax?: number;
  @IsOptional() @IsInt() @Min(0) kmMax?: number;
  @IsOptional() @IsInt() @Min(0) priceMin?: number;
  @IsOptional() @IsInt() @Min(0) priceMax?: number;

  @IsOptional() @IsArray() fuelTypes?: string[];
  @IsOptional() @IsArray() transmission?: string[];
  @IsOptional() @IsInt() hpMin?: number;
  @IsOptional() @IsInt() hpMax?: number;
  @IsOptional() @IsArray() vehicleTypes?: string[];

  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() postalCode?: string;
  @IsOptional() @IsInt() maxDistanceKm?: number;

  @IsOptional() @IsInt() doors?: number;
  @IsOptional() @IsInt() seats?: number;
  @IsOptional() @IsString() color?: string;

  @IsOptional() @IsBoolean() firstOwnerOnly?: boolean;
  @IsOptional() @IsBoolean() serviceHistory?: boolean;
  @IsOptional() @IsBoolean() nonSmoker?: boolean;
  @IsOptional() @IsBoolean() professionalSellerOnly?: boolean;
  @IsOptional() @IsBoolean() privateSellerOnly?: boolean;
  @IsOptional() @IsBoolean() warrantyRequired?: boolean;
  @IsOptional() @IsString() critairClass?: string;
  @IsOptional() @IsBoolean() accidentFree?: boolean;

  @IsOptional() @IsArray() equipment?: string[];

  @IsOptional() @IsBoolean() alertActive?: boolean;
  @IsOptional() @IsArray() alertChannels?: string[];
  @IsOptional() @IsString() alertMinScore?: string;
  @IsOptional() @IsInt() alertMaxPrice?: number;
  @IsOptional() @IsInt() alertMaxAgeMinutes?: number;
}
