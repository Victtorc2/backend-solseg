// src/modules/reportes/reportes.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ronda } from '../rondas/entities/ronda.entity';
import { Incidencia } from '../incidencias/entities/incidencia.entity';
import { ReportesPdfService } from './reportes-pdf.service';
import { ReportesController } from './reportes-pdf.controller'; // 👈 IMPORTANTE

@Module({
  imports: [TypeOrmModule.forFeature([Ronda, Incidencia])],
  controllers: [ReportesController], // 👈 AGREGA ESTO
  providers: [ReportesPdfService],
  exports: [ReportesPdfService],
})
export class ReportesModule {}
