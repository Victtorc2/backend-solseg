import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { Ronda } from './ronda.entity';

@Entity('fotos_ronda')
export class Foto {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Ronda, r => r.fotos, { onDelete: 'CASCADE' })
  ronda: Ronda;

  @Column()
  rondaId: string;

  @Column()
  filename: string;

  @Column()
  url: string; // ruta pública o endpoint para descargar

  @Column({ nullable: true })
  descripcion: string;

  @CreateDateColumn()
  uploadedAt: Date;
}
