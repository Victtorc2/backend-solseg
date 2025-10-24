import { IsString, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';

export class CreateBitacoraDto {
  @IsString()
  @IsNotEmpty()
  titulo: string;

  @IsString()
  @IsOptional()
  descripcion?: string;

  /** ID del operador o supervisor que crea la bitácora */
  @IsUUID()
  @IsNotEmpty()
  responsableId: string;
}
