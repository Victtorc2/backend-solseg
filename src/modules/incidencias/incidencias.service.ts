import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { Incidencia } from './entities/incidencia.entity';
import { CreateIncidenciaDto } from './dto/create-incidencia.dto';
import { UpdateIncidenciaDto } from './dto/update-incidencia.dto';
import { TurnosService } from '../turnos/turnos.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { TipoEvento } from '../bitacora/enums/tipo-evento.enum';
import { Turno } from '../turnos/entities/turno.entity';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class IncidenciasService {
  constructor(
    @InjectRepository(Incidencia)
    private readonly repo: Repository<Incidencia>,
    private readonly turnosService: TurnosService,
    private readonly bitacoraService: BitacoraService,
    private readonly notificacionesService: NotificacionesService,
    private readonly usersService: UsersService,
  ) {}

  // 🟢 Crear incidencia
  async crearIncidencia(
    dto: CreateIncidenciaDto,
    usuario: any,
    files?: Express.Multer.File[],
  ) {
    let turnoActivo: Turno | undefined = undefined;

    // Validar turno activo si es OPERADOR
    if (usuario.role === 'OPERADOR') {
      const turnosActivos = await this.turnosService.obtenerTurnosActivos();
      turnoActivo = turnosActivos.find(
        (t) => t.operador && t.operador.id === usuario.id,
      );

      if (!turnoActivo)
        throw new ForbiddenException('El operador no tiene un turno activo.');
    }

    // Guardar archivos (evidencias)
    const evidencias: {
      nombre: string;
      ruta: string;
      tipo: string;
      tamaño: number;
    }[] = [];

    if (files?.length) {
      const uploadDir = path.join(process.cwd(), 'uploads', 'incidencias');
      fs.mkdirSync(uploadDir, { recursive: true });

      for (const file of files) {
        const filePath = path.join(uploadDir, `${Date.now()}-${file.originalname}`);
        fs.writeFileSync(filePath, file.buffer);
        evidencias.push({
          nombre: file.originalname,
          ruta: filePath,
          tipo: file.mimetype,
          tamaño: file.size,
        });
      }
    }

    // Crear incidencia
    const nueva = this.repo.create({
      ...dto,
      autor: { id: usuario.id } as any,
      autorRol: usuario.role,
      turno: turnoActivo ? ({ id: turnoActivo.id } as any) : undefined,
      evidencias,
    });

    const guardada = await this.repo.save(nueva);

    // Registrar en bitácora
    if (turnoActivo?.bitacora?.id) {
      await this.bitacoraService.registrarEvento({
        bitacoraId: turnoActivo.bitacora.id,
        tipo: TipoEvento.NUEVA_INCIDENCIA,
        detalle: `Incidencia creada por ${usuario.nombre} (${usuario.role}). Título: "${dto.titulo || 'Sin título'}".`,
        operadorId: usuario.id.toString(),
      });
    }

    // 📢 Enviar notificaciones
    const supervisores = await this.usersService.buscarPorRol('SUPERVISOR');
    const operadores = await this.usersService.buscarPorRol('OPERADOR');

    const destinatarios = [...supervisores, ...operadores].filter(
      (u) => u.id !== usuario.id,
    );

    await this.notificacionesService.enviarNotificacion({
      titulo: 'Nueva incidencia registrada',
      mensaje: `El usuario ${usuario.nombre} reportó una incidencia: "${dto.titulo}".`,
      tipo: 'INCIDENCIA',
      destinatarios,
    });

    return guardada;
  }

  // 📄 Listar incidencias
  async listar(usuario: any) {
    if (usuario.role === 'SUPERVISOR') {
      return this.repo.find({ relations: ['autor', 'turno'] });
    }

    return this.repo.find({
      where: { autor: { id: usuario.id } },
      relations: ['autor', 'turno'],
    });
  }

  // 🔍 Detalle
  async detalle(id: string, usuario: any) {
    const incidencia = await this.repo.findOne({
      where: { id },
      relations: ['autor', 'turno'],
    });

    if (!incidencia) throw new NotFoundException('Incidencia no encontrada');

    if (usuario.role === 'OPERADOR' && incidencia.autor.id !== usuario.id)
      throw new ForbiddenException('No puedes ver esta incidencia');

    return incidencia;
  }

  // ✏️ Editar incidencia
  async editar(id: string, usuario: any, dto: UpdateIncidenciaDto) {
    const incidencia = await this.repo.findOne({
      where: { id },
      relations: ['autor', 'turno'],
    });

    if (!incidencia) throw new NotFoundException('Incidencia no encontrada');

    const minutos =
      (new Date().getTime() - incidencia.fechaCreacion.getTime()) / 60000;

    if (usuario.role === 'OPERADOR') {
      if (incidencia.autor.id !== usuario.id)
        throw new ForbiddenException('No puedes editar incidencias de otros');
      if (minutos > 30)
        throw new ForbiddenException(
          'Solo puedes editar dentro de los 30 minutos posteriores a la creación',
        );
    }

    Object.assign(incidencia, dto);
    const actualizada = await this.repo.save(incidencia);

    // Bitácora
    if (incidencia.turno?.bitacora?.id) {
      await this.bitacoraService.registrarEvento({
        bitacoraId: incidencia.turno.bitacora.id,
        tipo: TipoEvento.ACTUALIZAR_INCIDENCIA,
        detalle: `Incidencia editada por ${usuario.nombre}. Cambios: ${Object.keys(dto).join(', ')}`,
        operadorId: usuario.id.toString(),
      });
    }

    return actualizada;
  }

  // 🖼️ Subir evidencias
  async subirEvidencias(id: string, files: Express.Multer.File[]) {
    const incidencia = await this.repo.findOne({
      where: { id },
      relations: ['autor', 'turno'],
    });

    if (!incidencia) throw new NotFoundException('Incidencia no encontrada');

    const uploadDir = path.join(process.cwd(), 'uploads', 'incidencias', id);
    fs.mkdirSync(uploadDir, { recursive: true });

    const evidencias: {
      nombre: string;
      ruta: string;
      tipo: string;
      tamaño: number;
    }[] = [];

    for (const file of files) {
      const filePath = path.join(uploadDir, `${Date.now()}-${file.originalname}`);
      fs.writeFileSync(filePath, file.buffer);
      evidencias.push({
        nombre: file.originalname,
        ruta: filePath,
        tipo: file.mimetype,
        tamaño: file.size,
      });
    }

    incidencia.evidencias = [...(incidencia.evidencias || []), ...evidencias];
    await this.repo.save(incidencia);

    if (incidencia.turno?.bitacora?.id) {
      await this.bitacoraService.registrarEvento({
        bitacoraId: incidencia.turno.bitacora.id,
        tipo: TipoEvento.SUBIR_EVIDENCIA,
        detalle: `El usuario ${incidencia.autor.nombre} subió ${evidencias.length} archivo(s) a la incidencia "${incidencia.titulo || id}".`,
        operadorId: incidencia.autor.id.toString(),
      });
    }

    return {
      message: 'Evidencias guardadas correctamente',
      total: evidencias.length,
      archivos: evidencias.map((e) => ({
        nombre: e.nombre,
        tipo: e.tipo,
        tamaño: e.tamaño,
      })),
    };
  }
}
