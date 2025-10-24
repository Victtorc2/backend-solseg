import {
  Controller,
  Get,
  Param,
  Delete,
  Patch,
  Post,
  Body,
  ParseIntPipe,
} from '@nestjs/common';
import { NotificacionesService } from './notificaciones.service';

@Controller('notificaciones')
export class NotificacionesController {
  constructor(private readonly notificacionesService: NotificacionesService) {}

  /**
   * 🔹 Obtener todas las notificaciones de un usuario
   */
  @Get(':userId')
  listarPorUsuario(@Param('userId', ParseIntPipe) userId: number) {
    return this.notificacionesService.listarPorUsuario(userId);
  }

  /**
   * 🔹 Marcar una notificación como leída
   */
  @Patch(':id/leida')
  marcarComoLeida(@Param('id', ParseIntPipe) id: number) {
    return this.notificacionesService.marcarComoLeida(id);
  }

  /**
   * 🔹 Eliminar una notificación
   */
  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.notificacionesService.eliminar(id);
  }

  /**
   * 🔹 Crear y enviar una notificación (para pruebas desde Postman)
   * Ejemplo JSON:
   * {
   *   "titulo": "Nueva incidencia",
   *   "mensaje": "Se registró una incidencia en el área de producción",
   *   "tipo": "INCIDENCIA",
   *   "destinatarios": [2, 3]
   * }
   */
  @Post('crear')
  async crearNotificacion(@Body() data: any) {
    const { titulo, mensaje, tipo, destinatarios } = data;
    return this.notificacionesService.enviarNotificacion({
      titulo,
      mensaje,
      tipo,
      destinatarios,
    });
  }
}
