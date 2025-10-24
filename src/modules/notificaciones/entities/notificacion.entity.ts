  import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    CreateDateColumn,
  } from 'typeorm';
  import { User } from '../../users/entities/user.entity';

  @Entity('notificaciones')
  export class Notificacion {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    titulo: string;

    @Column()
    mensaje: string;

    @Column({ type: 'enum', enum: ['TURNO', 'INCIDENCIA'] })
    tipo: 'TURNO' | 'INCIDENCIA';

    @ManyToOne(() => User, (user) => user.notificaciones, { eager: true })
    destinatario: User;

    @CreateDateColumn()
    fecha: Date;

    @Column({ default: false })
    leido: boolean;
  }
