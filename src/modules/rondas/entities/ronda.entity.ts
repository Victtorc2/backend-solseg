import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Ocurrencia } from './ocurrencia.entity';
import { Foto } from './foto.entity';
import { Herramienta } from './herramienta.entity';

export enum EstadoRonda {
  EN_CURSO = 'EN_CURSO',
  FINALIZADA = 'FINALIZADA',
  INCOMPLETA = 'INCOMPLETA',
}

@Entity('rondas')
export class Ronda {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  turnoId: string;

  // 🧍‍♂️ Operador que realiza la ronda
  @ManyToOne(() => User, { eager: false })
  operador: User;

  @Column()
  operadorId: string;

  // 🧭 Supervisor (si la ronda es verificada o creada por él)
  @ManyToOne(() => User, { eager: false, nullable: true })
  supervisor: User;

  @Column({ nullable: true })
  supervisorId: string;

  @Column({ type: 'timestamp' })
  fechaInicio: Date;

  @Column({ type: 'timestamp', nullable: true })
  fechaFin: Date | null;

  @Column({ type: 'enum', enum: EstadoRonda, default: EstadoRonda.EN_CURSO })
  estado: EstadoRonda;

  @Column({ type: 'text', nullable: true })
  herramientasEntregadas: string | null;

  @Column({ type: 'simple-array', nullable: true })
  lugaresRecorridos: string[];

  @Column({ type: 'text', nullable: true })
  ubicacionInicio: string | null;

  @Column({ type: 'text', nullable: true })
  ubicacionFin: string | null;

  @Column({ type: 'int', nullable: true })
  duracionMinutos: number | null;

  @OneToMany(() => Ocurrencia, o => o.ronda, { cascade: true, eager: false })
  ocurrencias: Ocurrencia[];

  @OneToMany(() => Foto, f => f.ronda, { cascade: true, eager: false })
  fotos: Foto[];

  @OneToMany(() => Herramienta, h => h.ronda, { cascade: true, eager: false })
  herramientas: Herramienta[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
