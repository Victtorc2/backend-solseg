import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Turno } from '../../turnos/entities/turno.entity';
import { Incidencia } from '../../incidencias/entities/incidencia.entity';
import { Exclude } from 'class-transformer';
import { Notificacion } from 'src/modules/notificaciones/entities/notificacion.entity';

@Entity('usuarios')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 8 })
  dni: string;

  @Column({ length: 100 })
  nombre: string;

  @Exclude()
  @Column()
  password1: string;

  @Exclude()
  @Column()
  password2: string;

  @Column({ type: 'enum', enum: ['OPERADOR', 'SUPERVISOR'] })
  rol: 'OPERADOR' | 'SUPERVISOR';

  @Column({ default: true })
  activo: boolean;

  @OneToMany(() => Turno, (turno) => turno.operador)
  turnos: Turno[];

  @OneToMany(() => Incidencia, (incidencia) => incidencia.autor)
  incidencias: Incidencia[];

  @OneToMany(() => Notificacion, (notificacion) => notificacion.destinatario)
  notificaciones: Notificacion[];
}
