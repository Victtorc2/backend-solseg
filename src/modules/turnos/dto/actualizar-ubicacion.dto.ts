import { IsNotEmpty, IsString, IsNumber } from 'class-validator';

export class ActualizarUbicacionDto {
  @IsNotEmpty()
  @IsNumber({}, { message: 'El turnoId debe ser numérico.' })
  turnoId: number;

  @IsNotEmpty()
  @IsString({ message: 'La ubicación actual debe ser texto.' })
  ubicacionActual: string;
}
