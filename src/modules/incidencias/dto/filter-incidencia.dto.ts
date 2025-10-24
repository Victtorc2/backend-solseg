import { IsOptional, IsIn } from 'class-validator';

export class FilterIncidenciaDto {
  @IsOptional()
  @IsIn(['BAJA', 'MEDIA', 'ALTA'])
  severidad?: string;

  @IsOptional()
  operadorId?: number;
}
