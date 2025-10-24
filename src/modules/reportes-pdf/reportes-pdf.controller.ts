import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ReportesPdfService } from './reportes-pdf.service';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

import { Roles } from 'src/common/decorators/roles.decorator';

@Controller('reportes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportesController {
  constructor(private readonly reportesService: ReportesPdfService) {}

  @Get('rondas/:periodo')
  @Roles('SUPERVISOR')
  generarRondas(@Param('periodo') periodo: 'diario' | 'semanal' | 'mensual') {
    return this.reportesService.generarReporteRondas(periodo);
  }

  @Get('incidencias/:periodo')
  @Roles('SUPERVISOR')
  generarIncidencias(@Param('periodo') periodo: 'diario' | 'semanal' | 'mensual') {
    return this.reportesService.generarReporteIncidencias(periodo);
  }
}
