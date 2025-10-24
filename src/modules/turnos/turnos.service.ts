import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Turno, EstadoTurno } from './entities/turno.entity';
import { CrearTurnoDto } from './dto/crear-turno.dto';
import { FinalizarTurnoDto } from './dto/finalizar-turno.dto';
import { ActualizarUbicacionDto } from './dto/actualizar-ubicacion.dto';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { TrazabilidadService } from '../trazabilidad/trazabilidad.service';
import { ForzarCierreDto } from './dto/forzar-cierre.dto';
import { TipoEvento as TipoEventoTrazabilidad } from '../trazabilidad/entities/evento.entity';
import { TipoEvento as TipoEventoBitacora } from '../bitacora/enums/tipo-evento.enum';
import { BitacoraService } from '../bitacora/bitacora.service';
import { NotificacionesService } from '../notificaciones/notificaciones.service';

@Injectable()
export class TurnosService {
  constructor(
    @InjectRepository(Turno)
    private readonly turnoRepo: Repository<Turno>,
    private readonly usersService: UsersService,
    private readonly trazabilidadService: TrazabilidadService,
    private readonly bitacoraService: BitacoraService,
    private readonly notificacionesService: NotificacionesService,
  ) {}

  // 🟢 INICIAR TURNO
  async iniciarTurno(dto: CrearTurnoDto) {
    const operador: User = await this.usersService.findOne(dto.operadorId);
    if (!operador) throw new NotFoundException('Operador no encontrado');

    const turnoActivo = await this.turnoRepo.findOne({
      where: { operador: { id: operador.id }, estado: EstadoTurno.ACTIVO },
    });
    if (turnoActivo)
      throw new BadRequestException('El operador ya tiene un turno activo');

    // Crear bitácora asociada
    const nuevaBitacora = await this.bitacoraService.crear({
      titulo: `Bitácora del turno del operador ${operador.nombre}`,
      descripcion: `Registro de eventos del turno iniciado en ${dto.ubicacionInicio || 'ubicación no especificada'}.`,
      responsableId: operador.id.toString(),
    });

    // Crear el turno
    const nuevoTurno = this.turnoRepo.create({
      operador,
      estado: EstadoTurno.ACTIVO,
      horaInicio: new Date(),
      ubicacionInicio: dto.ubicacionInicio || undefined,
      bitacora: nuevaBitacora,
    });

    const guardado = await this.turnoRepo.save(nuevoTurno);

    // 🔹 Registrar trazabilidad y bitácora
    await this.trazabilidadService.registrarEvento({
      nombreOperador: operador.nombre,
      tipoEvento: TipoEventoTrazabilidad.INICIO_TURNO,
      nota: `El operador ${operador.nombre} inició su turno.`,
    });

    await this.bitacoraService.registrarEvento({
      bitacoraId: nuevaBitacora.id,
      tipo: TipoEventoBitacora.INICIO_TURNO,
      detalle: `El operador ${operador.nombre} inició su turno.`,
      operadorId: operador.id.toString(),
    });

    // 📢 Enviar notificación a supervisores
    const supervisores = await this.usersService.buscarPorRol('SUPERVISOR');
    await this.notificacionesService.enviarNotificacion({
      titulo: 'Inicio de turno',
      mensaje: `El operador ${operador.nombre} inició su turno.`,
      tipo: 'TURNO',
      destinatarios: supervisores,
    });

    return guardado;
  }

  // 🔄 ACTUALIZAR UBICACIÓN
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
      nota: `El operador ${turno.operador.nombre} actualizó su ubicación a ${dto.ubicacionActual}.`,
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

  // 🟠 FINALIZAR TURNO
  async finalizarTurno(dto: FinalizarTurnoDto) {
    const turno = await this.turnoRepo.findOne({
      where: { id: dto.turnoId },
      relations: ['operador', 'bitacora'],
    });
    if (!turno) throw new NotFoundException('Turno no encontrado');
    if (turno.estado !== EstadoTurno.ACTIVO)
      throw new BadRequestException('El turno no está activo');

    turno.horaFin = new Date();
    turno.estado = EstadoTurno.FINALIZADO;
    turno.ubicacionFin = dto.ubicacionFin || undefined;
    turno.observaciones = dto.observaciones || undefined;

    const finalizado = await this.turnoRepo.save(turno);

    await this.trazabilidadService.registrarEvento({
      nombreOperador: turno.operador.nombre,
      tipoEvento: TipoEventoTrazabilidad.FINALIZAR_TURNO,
      nota: `El operador ${turno.operador.nombre} finalizó su turno.`,
    });

    if (turno.bitacora) {
      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEventoBitacora.FINALIZAR_TURNO,
        detalle: `El operador ${turno.operador.nombre} finalizó su turno.`,
        operadorId: turno.operador.id.toString(),
      });
    }

    // 📢 Enviar notificación
    const supervisores = await this.usersService.buscarPorRol('SUPERVISOR');
    await this.notificacionesService.enviarNotificacion({
      titulo: 'Fin de turno',
      mensaje: `El operador ${turno.operador.nombre} finalizó su turno.`,
      tipo: 'TURNO',
      destinatarios: supervisores,
    });

    return finalizado;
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

    // 📢 Enviar notificación al operador afectado
    await this.notificacionesService.enviarNotificacion({
      titulo: 'Cierre forzado de turno',
      mensaje: `Tu turno fue cerrado por el supervisor. Motivo: ${dto.motivo ?? 'No especificado'}.`,
      tipo: 'TURNO',
      destinatarios: [turno.operador],
    });

    return cerrado;
  }

  // 📋 Otros métodos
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
}
