import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TurnosService } from './turnos.service';
import { TurnosController } from './turnos.controller';
import { Turno } from './entities/turno.entity';
import { UsersModule } from '../users/users.module';
import { TrazabilidadModule } from '../trazabilidad/trazabilidad.module';
import { BitacoraModule } from '../bitacora/bitacora.module';
import { NotificacionesModule } from '../notificaciones/notificaciones.module'; // 👈 agrega esto
@Module({
  imports: [
    TypeOrmModule.forFeature([Turno]),
    UsersModule,
    TrazabilidadModule,
    BitacoraModule,
        NotificacionesModule, // 👈 aquí también

  ],
  controllers: [TurnosController],
  providers: [TurnosService],
  exports: [
    TurnosService,
    TypeOrmModule, // 👈 AGREGA ESTO para exportar el repositorio de Turno
  ],
})
export class TurnosModule {}
