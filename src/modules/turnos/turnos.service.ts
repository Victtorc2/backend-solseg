import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Turno, EstadoTurno } from './entities/turno.entity';
import { CrearTurnoDto } from './dto/crear-turno.dto';
import { FinalizarTurnoDto } from './dto/finalizar-turno.dto';
import { ActualizarUbicacionDto } from './dto/actualizar-ubicacion.dto';
import { ForzarCierreDto } from './dto/forzar-cierre.dto';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { TrazabilidadService } from '../trazabilidad/trazabilidad.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import { TipoEvento as TipoEventoTrazabilidad } from '../trazabilidad/entities/evento.entity';
import { TipoEvento as TipoEventoBitacora } from '../bitacora/enums/tipo-evento.enum';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class TurnosService {
  private readonly logger = new Logger(TurnosService.name);

  constructor(
    @InjectRepository(Turno)
    private readonly turnoRepo: Repository<Turno>,
    private readonly usersService: UsersService,
    private readonly trazabilidadService: TrazabilidadService,
    private readonly bitacoraService: BitacoraService,
    private readonly notificacionesService: NotificacionesService,
  ) {}

  // 🟢 INICIAR TURNO (Operador o Supervisor)
  async iniciarTurno(dto: CrearTurnoDto) {
    const operador: User = await this.usersService.findOne(dto.operadorId);
    if (!operador) throw new NotFoundException('Usuario no encontrado');

    const rolUsuario = operador.rol?.toUpperCase();

    // Validar si ya tiene un turno activo
    const activo = await this.turnoRepo.findOne({
      where: { estado: EstadoTurno.ACTIVO, operador: { id: operador.id } },
      relations: ['operador'],
    });
    if (activo) {
      throw new BadRequestException(
        `Ya tienes un turno activo iniciado por ${operador.nombre}.`,
      );
    }

    // ✅ Crear bitácora
    const nuevaBitacora = await this.bitacoraService.crear({
      titulo: `Bitácora del turno de ${operador.nombre}`,
      descripcion: `Registro del turno iniciado en ${dto.ubicacionInicio || 'ubicación no especificada'}.`,
      responsableId: operador.id.toString(),
    });

    // ✅ Crear turno
    const nuevoTurno = this.turnoRepo.create({
      operador,
      estado: EstadoTurno.ACTIVO,
      horaInicio: new Date(),
      ubicacionInicio: dto.ubicacionInicio || undefined,
      bitacora: nuevaBitacora,
    });

    const guardado = await this.turnoRepo.save(nuevoTurno);

    // 📜 Registrar en trazabilidad y bitácora
    await this.trazabilidadService.registrarEvento({
      nombreOperador: operador.nombre,
      tipoEvento: TipoEventoTrazabilidad.INICIO_TURNO,
      nota: `${rolUsuario} ${operador.nombre} inició su turno.`,
    });

    await this.bitacoraService.registrarEvento({
      bitacoraId: nuevaBitacora.id,
      tipo: TipoEventoBitacora.INICIO_TURNO,
      detalle: `${rolUsuario} ${operador.nombre} inició su turno.`,
      operadorId: operador.id.toString(),
    });

    // 🔔 Notificar supervisores si el operador inició turno
    if (rolUsuario === 'OPERADOR') {
      const supervisores = await this.usersService.buscarPorRol('SUPERVISOR');
      await this.notificacionesService.enviarNotificacion({
        titulo: 'Inicio de turno',
        mensaje: `El operador ${operador.nombre} inició su turno.`,
        tipo: 'TURNO',
        destinatarios: supervisores,
      });
    }

    return guardado;
  }

  // 🟠 FINALIZAR TURNO
  async finalizarTurno(dto: FinalizarTurnoDto) {
    const turno = await this.turnoRepo.findOne({
      where: { id: dto.turnoId },
      relations: ['operador', 'bitacora'],
    });
    if (!turno) throw new NotFoundException('Turno no encontrado');
    if (turno.estado !== EstadoTurno.ACTIVO)
      throw new BadRequestException('El turno no está activo');

    const rolUsuario = turno.operador.rol?.toUpperCase();
    const horaActual = new Date();

    if (!turno.horaInicio)
      throw new BadRequestException('El turno no tiene hora de inicio.');

    const horasTranscurridas =
      (horaActual.getTime() - turno.horaInicio.getTime()) / (1000 * 60 * 60);

    // Validación específica solo para operadores
    if (rolUsuario === 'OPERADOR') {
      if (horasTranscurridas < 7)
        throw new BadRequestException(
          `No puedes finalizar el turno antes de 7 horas (actual: ${horasTranscurridas.toFixed(2)}h).`,
        );

      if (horasTranscurridas > 9)
        throw new BadRequestException(
          `El turno excedió las 9 horas (${horasTranscurridas.toFixed(
            2,
          )}h). Debe cerrarse con asistencia del supervisor.`,
        );
    }

    turno.horaFin = horaActual;
    turno.estado = EstadoTurno.FINALIZADO;
    turno.ubicacionFin = dto.ubicacionFin || undefined;
    turno.observaciones = dto.observaciones || undefined;

    const finalizado = await this.turnoRepo.save(turno);

    await this.trazabilidadService.registrarEvento({
      nombreOperador: turno.operador.nombre,
      tipoEvento: TipoEventoTrazabilidad.FINALIZAR_TURNO,
      nota: `${rolUsuario} ${turno.operador.nombre} finalizó su turno.`,
    });

    if (turno.bitacora) {
      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEventoBitacora.FINALIZAR_TURNO,
        detalle: `${rolUsuario} ${turno.operador.nombre} finalizó su turno.`,
        operadorId: turno.operador.id.toString(),
      });
    }

    if (rolUsuario === 'OPERADOR') {
      const supervisores = await this.usersService.buscarPorRol('SUPERVISOR');
      await this.notificacionesService.enviarNotificacion({
        titulo: 'Fin de turno',
        mensaje: `El operador ${turno.operador.nombre} finalizó su turno.`,
        tipo: 'TURNO',
        destinatarios: supervisores,
      });
    }

    return finalizado;
  }

  // 🟡 ACTUALIZAR UBICACIÓN
  async actualizarUbicacion(dto: ActualizarUbicacionDto) {
    const turno = await this.turnoRepo.findOne({
      where: { id: dto.turnoId },
      relations: ['operador', 'bitacora'],
    });
    if (!turno) throw new NotFoundException('Turno no encontrado');
    if (turno.estado !== EstadoTurno.ACTIVO)
      throw new BadRequestException('El turno no está activo');

    turno.ubicacionActual = dto.ubicacionActual || undefined;
    const actualizado = await this.turnoRepo.save(turno);

    await this.trazabilidadService.registrarEvento({
      nombreOperador: turno.operador.nombre,
      tipoEvento: TipoEventoTrazabilidad.ACTUALIZAR_UBICACION,
      nota: `${turno.operador.nombre} actualizó su ubicación a ${dto.ubicacionActual}.`,
    });

    if (turno.bitacora) {
      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEventoBitacora.OTRO,
        detalle: `Ubicación actualizada a ${dto.ubicacionActual}.`,
        operadorId: turno.operador.id.toString(),
      });
    }

    return actualizado;
  }

  // 🔴 CIERRE FORZADO
  async forzarCierre(dto: ForzarCierreDto) {
    const turno = await this.turnoRepo.findOne({
      where: { id: dto.turnoId },
      relations: ['operador', 'bitacora'],
    });
    if (!turno) throw new NotFoundException('Turno no encontrado');
    if (turno.estado !== EstadoTurno.ACTIVO)
      throw new BadRequestException('Solo se pueden cerrar turnos activos');

    turno.estado = EstadoTurno.CERRADO;
    turno.horaFin = new Date();
    turno.observaciones = dto.motivo ?? 'Cierre forzado por el supervisor.';

    const cerrado = await this.turnoRepo.save(turno);

    await this.trazabilidadService.registrarEvento({
      nombreOperador: turno.operador.nombre,
      tipoEvento: TipoEventoTrazabilidad.CIERRE_FORZADO,
      nota: `El supervisor cerró el turno del operador ${turno.operador.nombre}. Motivo: ${dto.motivo ?? 'No especificado'}.`,
    });

    if (turno.bitacora) {
      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEventoBitacora.CIERRE_FORZADO,
        detalle: `Cierre forzado. Motivo: ${dto.motivo ?? 'No especificado'}.`,
        operadorId: turno.operador.id.toString(),
      });
    }

    await this.notificacionesService.enviarNotificacion({
      titulo: 'Cierre forzado de turno',
      mensaje: `Tu turno fue cerrado por el supervisor. Motivo: ${dto.motivo ?? 'No especificado'}.`,
      tipo: 'TURNO',
      destinatarios: [turno.operador],
    });

    return cerrado;
  }

  // 📋 LISTADOS
  async obtenerTurnos() {
    return this.turnoRepo.find({
      order: { creadoEn: 'DESC' },
      relations: ['operador', 'bitacora'],
    });
  }

  async obtenerTurnosActivos() {
    return this.turnoRepo.find({
      where: { estado: EstadoTurno.ACTIVO },
      relations: ['operador', 'bitacora'],
    });
  }

  // 🧾 HISTORIAL DE TURNOS (por usuario)
  async obtenerHistorialPorUsuario(usuarioId: number) {
    // Devuelve los registros del usuario (puedes filtrar por estados finalizados/cerrados si lo deseas)
    return this.turnoRepo.find({
      where: { operador: { id: usuarioId } },
      order: { creadoEn: 'DESC' },
      relations: ['operador', 'bitacora'],
    });
  }

  // 🔧 Limpia historial personal: elimina turnos FINALIZADOS de ese usuario con horaFin <= hace7Dias
  async limpiarHistorialPorUsuario(usuarioId: number) {
    const hace7Dias = new Date();
    hace7Dias.setDate(hace7Dias.getDate() - 7);

    const antiguos = await this.turnoRepo.find({
      where: {
        estado: EstadoTurno.FINALIZADO,
        horaFin: LessThan(hace7Dias),
        operador: { id: usuarioId },
      },
    });

    if (antiguos.length > 0) {
      await this.turnoRepo.remove(antiguos);
      this.logger.log(`🧹 ${antiguos.length} turnos antiguos del usuario ${usuarioId} eliminados (>7 días).`);
    }

    return { deleted: antiguos.length };
  }

  // 🔧 Limpieza global parametrizable (por defecto se usa 30 días cuando la llama un supervisor)
  async limpiarHistorialGlobal(days = 30) {
    const desde = new Date();
    desde.setDate(desde.getDate() - days);

    const antiguos = await this.turnoRepo.find({
      where: {
        estado: EstadoTurno.FINALIZADO,
        horaFin: LessThan(desde),
      },
    });

    if (antiguos.length > 0) {
      await this.turnoRepo.remove(antiguos);
      this.logger.log(`🧹 ${antiguos.length} turnos antiguos eliminados (mayores a ${days} días).`);
    }

    return { deleted: antiguos.length };
  }

  // 🕒 Cron: limpieza global diaria (30 días)
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cronLimpiarHistorialGlobal() {
    try {
      await this.limpiarHistorialGlobal(30);
    } catch (e) {
      this.logger.error('Error en cronLimpiarHistorialGlobal: ' + e);
    }
  }
}
