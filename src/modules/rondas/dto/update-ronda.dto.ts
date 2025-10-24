import { IsOptional, IsArray, IsString } from 'class-validator';

export class UpdateRondaDto {
  @IsOptional()
  @IsArray()
  lugaresRecorridos?: string[];

  @IsOptional()
  @IsString()
  observacionesFinales?: string;

  @IsOptional()
  @IsString()
  ubicacionFin?: string;
}
