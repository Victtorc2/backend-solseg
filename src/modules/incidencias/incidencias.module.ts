import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Incidencia } from './entities/incidencia.entity';
import { IncidenciasService } from './incidencias.service';
import { IncidenciasController } from './incidencias.controller';
import { TurnosModule } from '../turnos/turnos.module';
import { BitacoraModule } from '../bitacora/bitacora.module'; // ✅ agregado
import { NotificacionesModule } from '../notificaciones/notificaciones.module'; // 👈 agrega esto
import { UsersModule } from '../users/users.module'; 
@Module({
  imports: [
    TypeOrmModule.forFeature([Incidencia]),
    TurnosModule,
    BitacoraModule,
         NotificacionesModule, UsersModule // 👈 aquí también

  ],
  controllers: [IncidenciasController],
  providers: [IncidenciasService],
})
export class IncidenciasModule {}
