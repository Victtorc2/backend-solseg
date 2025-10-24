import { IsOptional, IsString, IsIn } from 'class-validator';

export class UpdateIncidenciaDto {
  @IsOptional()
  @IsString()
  titulo?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsString()
  categoria?: string;

  @IsOptional()
  @IsIn(['BAJA', 'MEDIA', 'ALTA'])
  severidad?: 'BAJA' | 'MEDIA' | 'ALTA';

  @IsOptional()
  @IsIn(['ABIERTA', 'EN_REVISION', 'CERRADA'])
  estado?: 'ABIERTA' | 'EN_REVISION' | 'CERRADA';
}
