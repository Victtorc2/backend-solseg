import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ronda } from '../rondas/entities/ronda.entity';
import { Incidencia } from '../incidencias/entities/incidencia.entity';
import { ReportesPdfService } from './reportes-pdf.service';
import { ReportesController } from './reportes-pdf.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Ronda, Incidencia])],
  controllers: [ReportesController], 
  providers: [ReportesPdfService],
  exports: [ReportesPdfService],
})
export class ReportesModule {}
