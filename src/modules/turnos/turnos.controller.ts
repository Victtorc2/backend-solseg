import { 
  Controller, Post, Body, Get, Param, Patch, UseGuards 
} from '@nestjs/common';
import { TurnosService } from './turnos.service';
import { CrearTurnoDto } from './dto/crear-turno.dto';
import { FinalizarTurnoDto } from './dto/finalizar-turno.dto';
import { ActualizarUbicacionDto } from './dto/actualizar-ubicacion.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ForzarCierreDto } from './dto/forzar-cierre.dto';

@Controller('turnos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}

  @Post('iniciar')
  @Roles('OPERADOR')
  iniciarTurno(@Body() dto: CrearTurnoDto) {
    return this.turnosService.iniciarTurno(dto);
  }

  @Patch('finalizar')
  @Roles('OPERADOR')
  finalizarTurno(@Body() dto: FinalizarTurnoDto) {
    return this.turnosService.finalizarTurno(dto);
  }

  @Patch('  ')
  @Roles('OPERADOR')
  actualizarUbicacion(@Body() dto: ActualizarUbicacionDto) {
    return this.turnosService.actualizarUbicacion(dto);
  }

  @Get()
  @Roles('SUPERVISOR')
  obtenerTurnos() {
    return this.turnosService.obtenerTurnos();
  }

  @Get('activos')
  @Roles('SUPERVISOR')
  obtenerTurnosActivos() {
    return this.turnosService.obtenerTurnosActivos();
  }

 @Patch('forzar')
@Roles('SUPERVISOR')
forzarCierre(@Body() dto: ForzarCierreDto) {
  return this.turnosService.forzarCierre(dto);
}

}
