import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { BitacoraEvento } from './bitacora-evento.entity';

@Entity('bitacoras')
export class Bitacora {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { eager: true })
  responsable: User;

  @Column({ type: 'varchar', length: 255 })
  titulo: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @OneToMany(() => BitacoraEvento, (evento) => evento.bitacora, {
    cascade: true,
  })
  eventos: BitacoraEvento[];

  @CreateDateColumn()
  fechaCreacion: Date;
}
