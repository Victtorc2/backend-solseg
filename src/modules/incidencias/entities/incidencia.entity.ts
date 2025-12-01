import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';
import { User } from 'src/modules/users/entities/user.entity';
import { Turno } from 'src/modules/turnos/entities/turno.entity';

@Entity('incidencias')
export class Incidencia {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  titulo: string;

  @Column()
  descripcion: string;

  @Column()
  categoria: string;

  @Column()
  severidad: string;

  @Column({ default: 'ABIERTA' })
  estado: string;

  @ManyToOne(() => User, (user) => user.incidencias, { eager: true })
  autor: User;

  @Column({ nullable: false, default: 'OPERADOR' })
  autorRol: string;

  @ManyToOne(() => Turno, (turno) => turno.incidencias, { nullable: true, eager: true })
  turno: Turno;

@Column({ type: 'json', nullable: true })
evidencias: {
  nombre: string;
  ruta: string;
  tipo: string;
  tamaño: number;
}[];


  @CreateDateColumn()
  fechaCreacion: Date;

  @UpdateDateColumn()
  fechaActualizacion: Date;
}
