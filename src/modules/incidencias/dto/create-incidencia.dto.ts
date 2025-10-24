import { IsNotEmpty, IsString, IsIn } from 'class-validator';

export class CreateIncidenciaDto {
  @IsNotEmpty()
  @IsString()
  titulo: string;

  @IsNotEmpty()
  @IsString()
  descripcion: string;

  @IsNotEmpty()
  @IsString()
  categoria: string;

  @IsNotEmpty()
  @IsIn(['BAJA', 'MEDIA', 'ALTA'])
  severidad: 'BAJA' | 'MEDIA' | 'ALTA';
}
