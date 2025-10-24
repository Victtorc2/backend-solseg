import { IsOptional, IsEnum, IsString } from 'class-validator';
import { TipoEvento } from '../entities/evento.entity';

export class FiltroEventosDto {
  @IsOptional()
  @IsString()
  nombreOperador?: string;

  @IsOptional()
  @IsEnum(TipoEvento)
  tipoEvento?: TipoEvento;
}
