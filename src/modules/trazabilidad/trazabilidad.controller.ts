import { Controller, Post, Body, Get, Query, UseGuards } from '@nestjs/common';
import { TrazabilidadService } from './trazabilidad.service';
import { CrearEventoDto } from './dto/crear-evento.dto';
import { FiltroEventosDto } from './dto/filtro-eventos.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('trazabilidad')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TrazabilidadController {
  constructor(private readonly trazabilidadService: TrazabilidadService) {}

  // 🔹 OPERADOR registra evento
  @Post('registrar')
  @Roles('OPERADOR')
  registrarEvento(@Body() dto: CrearEventoDto) {
    return this.trazabilidadService.registrarEvento(dto);
  }

  // 🔹 SUPERVISOR ve todos los eventos
  @Get()
  @Roles('SUPERVISOR')
  listarEventos(@Query() filtro: FiltroEventosDto) {
    return this.trazabilidadService.listarEventos(filtro);
  }
}
