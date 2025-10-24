import { IsEnum, IsOptional, IsString } from 'class-validator';
import { TipoEvento } from '../entities/evento.entity';

export class CrearEventoDto {
  @IsString()
  nombreOperador: string;

  @IsEnum(TipoEvento)
  tipoEvento: TipoEvento;

  @IsOptional()
  @IsString()
  nota?: string;
}
