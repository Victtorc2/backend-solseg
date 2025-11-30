import { IsNotEmpty, IsOptional, IsString, IsNumber } from 'class-validator';

export class FinalizarTurnoDto {
  @IsNotEmpty()
  @IsNumber({}, { message: 'El turnoId debe ser numérico.' })
  turnoId: number;

  @IsOptional()
  @IsString()
  ubicacionFin?: string;

  @IsOptional()
  @IsString()
  observaciones?: string;
}
