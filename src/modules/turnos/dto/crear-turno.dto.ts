import { IsNotEmpty, IsOptional, IsString, IsNumber } from 'class-validator';

export class CrearTurnoDto {
  @IsNotEmpty()
  @IsNumber({}, { message: 'El operadorId debe ser numérico.' })
  operadorId: number;

  @IsOptional()
  @IsString()
  ubicacionInicio?: string;
}
