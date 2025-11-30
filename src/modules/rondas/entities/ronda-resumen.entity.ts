import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('ronda_resumen')
export class RondaResumen {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  rondaId: string;

  @Column()
  operadorId: string;

  @Column()
  operadorNombre: string;

  // 👁️ Supervisor que revisa o crea la ronda (opcional)
  @Column({ nullable: true })
  supervisorId: string;

  @Column({ nullable: true })
  supervisorNombre: string;

  @Column({ type: 'timestamp' })
  fechaInicio: Date;

  @Column({ type: 'timestamp', nullable: true })
  fechaFin: Date;

  @Column({ type: 'int', nullable: true })
  duracionMinutos: number;

  @Column({ type: 'int', nullable: true })
  zonasVisitadas: number;

  @Column({ type: 'int', nullable: true })
  ocurrencias: number;

  @Column()
  estado: string;
}
