import { IsNotEmpty, IsString } from 'class-validator';

export class ActualizarUbicacionDto {
  @IsNotEmpty()
  turnoId: number;

  @IsString()
  ubicacionActual: string;
}
