import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { Bitacora } from './bitacora.entity';
import { TipoEvento } from '../enums/tipo-evento.enum';
import { User } from '../../users/entities/user.entity';

@Entity('bitacora_eventos')
export class BitacoraEvento {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Bitacora, (bitacora) => bitacora.eventos, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bitacora_id' })
  bitacora: Bitacora;

  @Column({ type: 'enum', enum: TipoEvento })
  tipo: TipoEvento;

  @Column({ type: 'text' })
  detalle: string;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'operador_id' })
  operador: User;

  @CreateDateColumn()
  fechaRegistro: Date;
}
