import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class FinalizarTurnoDto {
  @IsNotEmpty()
  turnoId: number;

  @IsOptional()
  @IsString()
  ubicacionFin?: string;

  @IsOptional()
  @IsString()
  observaciones?: string;
}
