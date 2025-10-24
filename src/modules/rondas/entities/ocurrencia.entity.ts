import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { Ronda } from './ronda.entity';

export enum Severidad {
  LEVE = 'LEVE',
  MEDIA = 'MEDIA',
  CRITICA = 'CRITICA',
}

@Entity('ocurrencias')
export class Ocurrencia {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Ronda, r => r.ocurrencias, { onDelete: 'CASCADE' })
  ronda: Ronda;

  @Column()
  rondaId: string;

  @Column({ type: 'text' })
  descripcion: string;

  @Column({ type: 'enum', enum: Severidad, default: Severidad.LEVE })
  severidad: Severidad;

  @Column({ type: 'text', nullable: true })
  ubicacion: string | null;

  @CreateDateColumn()
  fechaHora: Date;

  @Column({ default: 'REPORTADO' })
  estado: string;
}
