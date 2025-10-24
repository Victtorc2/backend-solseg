import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Incidencia } from '../../incidencias/entities/incidencia.entity';
import { Bitacora } from '../../bitacora/entities/bitacora.entity'; // 👈 Importamos Bitacora

export enum EstadoTurno {
  DISPONIBLE = 'DISPONIBLE',
  ACTIVO = 'ACTIVO',
  FINALIZADO = 'FINALIZADO',
  CERRADO = 'CERRADO',
}

@Entity('turnos')
export class Turno {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, (user) => user.turnos, { eager: true })
  operador: User;

  @Column({ type: 'enum', enum: EstadoTurno, default: EstadoTurno.DISPONIBLE })
  estado: EstadoTurno;

  @Column({ type: 'datetime', nullable: true })
  horaInicio?: Date | null;

  @Column({ type: 'datetime', nullable: true })
  horaFin?: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  ubicacionInicio?: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  ubicacionFin?: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  ubicacionActual?: string | null;

  @Column({ type: 'text', nullable: true })
  observaciones?: string | null;

  @CreateDateColumn()
  creadoEn: Date;

  @UpdateDateColumn()
  actualizadoEn: Date;

  // ✅ Relación inversa hacia incidencias
  @OneToMany(() => Incidencia, (incidencia) => incidencia.turno)
  incidencias: Incidencia[];

  // ✅ Nueva relación con Bitácora (uno a uno)
  @OneToOne(() => Bitacora, { cascade: true, eager: true })
  @JoinColumn() // Crea la columna "bitacoraId" en la tabla de turnos
  bitacora: Bitacora;
}
