import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  UseGuards,
  Param,
  Req,
  Delete,
  ForbiddenException, 
} from '@nestjs/common';
import { TurnosService } from './turnos.service';
import { CrearTurnoDto } from './dto/crear-turno.dto';
import { FinalizarTurnoDto } from './dto/finalizar-turno.dto';
import { ActualizarUbicacionDto } from './dto/actualizar-ubicacion.dto';
import { ForzarCierreDto } from './dto/forzar-cierre.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('turnos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}

  // 🟢 Iniciar turno
  @Post('iniciar')
  @Roles('OPERADOR', 'SUPERVISOR')
  async iniciarTurno(@Body() dto: CrearTurnoDto) {
    return await this.turnosService.iniciarTurno(dto);
  }

  // 🟠 Finalizar turno
  @Patch('finalizar')
  @Roles('OPERADOR', 'SUPERVISOR')
  async finalizarTurno(@Body() dto: FinalizarTurnoDto) {
    return await this.turnosService.finalizarTurno(dto);
  }

  // 🟡 Actualizar ubicación en tiempo real
  @Patch('ubicacion')
  @Roles('OPERADOR', 'SUPERVISOR')
  async actualizarUbicacion(@Body() dto: ActualizarUbicacionDto) {
    return await this.turnosService.actualizarUbicacion(dto);
  }

  // 🔴 Forzar cierre (solo supervisor)
  @Patch('forzar')
  @Roles('SUPERVISOR')
  async forzarCierre(@Body() dto: ForzarCierreDto) {
    return await this.turnosService.forzarCierre(dto);
  }

  // 📋 Obtener todos los turnos (solo supervisor)
  @Get()
  @Roles('SUPERVISOR')
  async obtenerTurnos() {
    return await this.turnosService.obtenerTurnos();
  }

  // 🟢 Obtener solo turnos activos
  @Get('activos')
  @Roles('OPERADOR', 'SUPERVISOR')
  async obtenerTurnosActivos() {
    return await this.turnosService.obtenerTurnosActivos();
  }

  // 📜 Obtener historial de turnos por usuario
  @Get('historial/:usuarioId')
  @Roles('OPERADOR', 'SUPERVISOR')
  async obtenerHistorial(@Param('usuarioId') usuarioId: string) {
    console.log('📡 Petición recibida a /turnos/historial/' + usuarioId);
    const id = Number(usuarioId);
    if (isNaN(id)) {
      throw new Error('El parámetro usuarioId debe ser numérico');
    }
    return await this.turnosService.obtenerHistorialPorUsuario(id);
  }

  // 🧹 Limpieza automática / acción manual (compatibilidad)
  // Este endpoint lo dejamos para compatibilidad: realiza una limpieza global (30 días) y está restringido a SUPERVISOR.
  @Get('limpiar/historial')
  @Roles('SUPERVISOR')
  async limpiarHistorialAntiguo() {
    return await this.turnosService.limpiarHistorialGlobal(30);
  }

  // 🔒 Limpieza personal: permite a un usuario (operador o supervisor) limpiar SU propio historial (>7 días).
  // Si el que llama NO es supervisor, solo podrá eliminar su propio historial (req.user.id === usuarioId).
  @Delete('historial/limpiar/:usuarioId')
  @Roles('OPERADOR', 'SUPERVISOR')
  async limpiarHistorialUsuario(@Param('usuarioId') usuarioId: string, @Req() req: any) {
    const id = Number(usuarioId);
    if (isNaN(id)) throw new Error('El parámetro usuarioId debe ser numérico');

    const requester = req.user || {};
    const requesterId = Number(requester.id ?? requester.userId ?? 0);
    const requesterRol = (requester.rol ?? requester.role ?? '').toString().toUpperCase();

    // Si no es supervisor y no coincide con el id solicitado -> forbidden
    if (requesterRol !== 'SUPERVISOR' && requesterId !== id) {
      throw new ForbiddenException('No puedes limpiar el historial de otro usuario.');
    }

    return await this.turnosService.limpiarHistorialPorUsuario(id);
  }

  // 🔧 Limpieza global (solo supervisor) — puedes invocarla manualmente desde UI o usar el cron.
  @Delete('historial/limpiar/global')
  @Roles('SUPERVISOR')
  async limpiarHistorialGlobalEndpoint() {
    return await this.turnosService.limpiarHistorialGlobal(30);
  }
}
