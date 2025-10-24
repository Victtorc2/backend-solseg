import { IsOptional, IsString, IsArray } from 'class-validator';

export class CreateRondaDto {
  @IsString()
  turnoId: string;

  @IsOptional()
  @IsString()
  herramientasEntregadas?: string;

  @IsOptional()
  @IsArray()
  lugaresRecorridos?: string[];

  @IsOptional()
  @IsString()
  ubicacionInicio?: string;
}
