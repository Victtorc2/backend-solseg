// src/modules/rondas/rondas.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RondasService } from './rondas.service';
import { RondasController } from './rondas.controller';
import { Ronda } from './entities/ronda.entity';
import { Ocurrencia } from './entities/ocurrencia.entity';
import { Foto } from './entities/foto.entity';
import { Herramienta } from './entities/herramienta.entity';
import { RondaResumen } from './entities/ronda-resumen.entity';
import { BitacoraModule } from '../bitacora/bitacora.module'; // ✅ importar módulo
import { TurnosModule } from '../turnos/turnos.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Ronda, Ocurrencia, Foto, Herramienta, RondaResumen]),
    BitacoraModule,TurnosModule // ✅ agregar aquí
  ],
  providers: [RondasService],
  exports: [RondasService],
  controllers: [RondasController],
})
export class RondasModule {}
