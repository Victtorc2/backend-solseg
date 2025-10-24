import { IsString, IsOptional } from 'class-validator';
import { Severidad } from '../entities/ocurrencia.entity';

export class CreateOcurrenciaDto {
  @IsString()
  descripcion: string;

  @IsOptional()
  severidad?: Severidad;

  @IsOptional()
  @IsString()
  ubicacion?: string;
}
