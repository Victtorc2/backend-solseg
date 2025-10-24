import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CrearTurnoDto {
  @IsNotEmpty()
  operadorId: number;

  @IsOptional()
  @IsString()
  ubicacionInicio?: string;
}
