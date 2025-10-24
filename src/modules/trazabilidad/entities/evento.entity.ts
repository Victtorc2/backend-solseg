import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export enum TipoEvento {
  INICIO_TURNO = 'INICIO_TURNO',
  FINALIZAR_TURNO = 'FINALIZAR_TURNO',
  ACTUALIZAR_UBICACION = 'ACTUALIZAR_UBICACION',
  CIERRE_FORZADO = 'CIERRE_FORZADO',
  INCIDENCIA = 'INCIDENCIA',
}

@Entity('eventos')
export class Evento {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  nombreOperador: string;

  @Column({ type: 'enum', enum: TipoEvento })
  tipoEvento: TipoEvento;

  @Column({ type: 'text', nullable: true })
  nota: string | null;

  @CreateDateColumn()
  horaEvento: Date;
}

