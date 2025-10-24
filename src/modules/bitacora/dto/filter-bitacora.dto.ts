import { IsOptional, IsEnum, IsDateString } from 'class-validator';
import { TipoEvento } from '../enums/tipo-evento.enum';

export class FilterBitacoraDto {
  @IsOptional()
  @IsEnum(TipoEvento)
  tipoEvento?: TipoEvento;

  @IsOptional()
  @IsDateString()
  desde?: string;

  @IsOptional()
  @IsDateString()
  hasta?: string;
}
