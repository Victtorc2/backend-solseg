import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class ForzarCierreDto {
  @IsNotEmpty({ message: 'El turnoId es obligatorio.' })
  @IsNumber({}, { message: 'El turnoId debe ser numérico.' })
  turnoId: number;

  @IsOptional()
  @IsString({ message: 'El motivo debe ser un texto válido.' })
  motivo?: string;
}
