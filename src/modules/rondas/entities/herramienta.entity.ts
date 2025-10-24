import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Ronda } from './ronda.entity';

@Entity('herramientas_ronda')
export class Herramienta {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Ronda, r => r.herramientas, { onDelete: 'CASCADE' })
  ronda: Ronda;

  @Column()
  rondaId: string;

  @Column()
  nombre: string;

  @Column({ nullable: true })
  estado: string; // 'ENTREGADA', 'FALTANTE', etc.
}
