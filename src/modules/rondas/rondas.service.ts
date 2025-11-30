import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';
import { Ronda, EstadoRonda } from './entities/ronda.entity';
import { RondaResumen } from './entities/ronda-resumen.entity';
import { Ocurrencia } from './entities/ocurrencia.entity';
import { Foto } from './entities/foto.entity';
import { Herramienta } from './entities/herramienta.entity';
import { Turno } from '../turnos/entities/turno.entity';
import { CreateRondaDto } from './dto/create-ronda.dto';
import { CreateOcurrenciaDto } from './dto/create-ocurrencia.dto';
import { BitacoraService } from '../bitacora/bitacora.service';
import { TipoEvento } from '../bitacora/enums/tipo-evento.enum';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class RondasService {
  constructor(
    @InjectRepository(Ronda) private readonly rondaRepo: Repository<Ronda>,
    @InjectRepository(RondaResumen) private readonly resumenRepo: Repository<RondaResumen>,
    @InjectRepository(Ocurrencia) private readonly ocurrenciaRepo: Repository<Ocurrencia>,
    @InjectRepository(Foto) private readonly fotoRepo: Repository<Foto>,
    @InjectRepository(Herramienta) private readonly herramientaRepo: Repository<Herramienta>,
    @InjectRepository(Turno) private readonly turnoRepo: Repository<Turno>,
    private readonly bitacoraService: BitacoraService,
  ) { }

  // ===========================================================
  // 🟢 CREAR RONDA (OPERADOR o SUPERVISOR)
  // ===========================================================
  async crearRonda(
    createDto: CreateRondaDto,
    usuarioId: string,
    usuarioNombre: string,
    rol?: string,
  ) {
    const { turnoId } = createDto;

    // validar existencia de ronda abierta por este usuario como operador
    const abierta = await this.rondaRepo.findOne({
      where: { operadorId: usuarioId, estado: EstadoRonda.EN_CURSO },
    });
    if (abierta) throw new BadRequestException('Ya tienes una ronda en curso.');

    // validar turno
    const turnoIdNum = Number(turnoId);
    if (isNaN(turnoIdNum)) throw new BadRequestException('El turnoId debe ser numérico.');

    const turno = await this.turnoRepo.findOne({
      where: { id: turnoIdNum },
      relations: ['bitacora'],
    });
    if (!turno) throw new NotFoundException('Turno no encontrado.');

    // preparar datos usando DeepPartial para evitar problemas de sobrecarga
    const rondaData: DeepPartial<Ronda> = {
      turnoId: String(turnoId),
      operadorId: usuarioId,
      // si el rol es SUPERVISOR, lo dejamos como supervisorId; en otro caso omitimos
      supervisorId: rol === 'SUPERVISOR' ? usuarioId : undefined,
      fechaInicio: new Date(),
      estado: EstadoRonda.EN_CURSO,
      herramientasEntregadas: createDto.herramientasEntregadas ?? undefined,
      lugaresRecorridos: createDto.lugaresRecorridos ?? [],
      ubicacionInicio: createDto.ubicacionInicio ?? undefined,
    };

    const ronda = this.rondaRepo.create(rondaData as DeepPartial<Ronda>);
    const saved = await this.rondaRepo.save(ronda);

    // resumen
    const resumenData: DeepPartial<RondaResumen> = {
      rondaId: saved.id,
      operadorId: usuarioId,
      operadorNombre: usuarioNombre,
      supervisorId: rol === 'SUPERVISOR' ? usuarioId : undefined,
      supervisorNombre: rol === 'SUPERVISOR' ? usuarioNombre : undefined,
      fechaInicio: saved.fechaInicio,
      estado: saved.estado,
      zonasVisitadas: (saved.lugaresRecorridos || []).length,
      ocurrencias: 0,
    };

    const resumen = this.resumenRepo.create(resumenData as DeepPartial<RondaResumen>);
    await this.resumenRepo.save(resumen);

    // evento bitácora (si existe bitacora en el turno)
    if (turno.bitacora) {
      const prefijo = rol === 'SUPERVISOR' ? 'El supervisor' : 'El operador';
      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEvento.INICIO_RONDA,
        detalle: `${prefijo} ${usuarioNombre} inició una nueva ronda.`,
        operadorId: usuarioId,
      });
    }

    return saved;
  }

  // ===========================================================
  // 🟡 FINALIZAR RONDA (OPERADOR o SUPERVISOR)
  // ===========================================================
  async finalizarRonda(
    rondaId: string,
    usuarioId: string,
    ubicacionFin?: string,
    rol?: string,
  ) {
    const ronda = await this.rondaRepo.findOne({ where: { id: rondaId } });
    if (!ronda) throw new NotFoundException('Ronda no encontrada.');

    // autorización: puede finalizar quien sea operador o supervisor asignado a la ronda
    const esPropietario = ronda.operadorId === usuarioId || ronda.supervisorId === usuarioId;
    if (!esPropietario)
      throw new BadRequestException('No puedes finalizar una ronda que no es tuya.');

    if (ronda.estado !== EstadoRonda.EN_CURSO)
      throw new BadRequestException('La ronda ya fue finalizada.');

    ronda.fechaFin = new Date();
    ronda.ubicacionFin = ubicacionFin ?? null;
    ronda.duracionMinutos = Math.round(
      (ronda.fechaFin.getTime() - ronda.fechaInicio.getTime()) / 60000,
    );
    ronda.estado = EstadoRonda.FINALIZADA;

    const saved = await this.rondaRepo.save(ronda);

    // actualizar resumen
    const resumen = await this.resumenRepo.findOne({ where: { rondaId } });
    if (resumen) {
      resumen.fechaFin = ronda.fechaFin;
      resumen.duracionMinutos = ronda.duracionMinutos;
      resumen.zonasVisitadas = (ronda.lugaresRecorridos || []).length;
      resumen.ocurrencias = await this.ocurrenciaRepo.countBy({ rondaId });
      resumen.estado = ronda.estado;
      await this.resumenRepo.save(resumen);
    }

    // registrar evento en bitácora si aplica
    const turnoIdNum = Number(ronda.turnoId);
    const turno = isNaN(turnoIdNum)
      ? null
      : await this.turnoRepo.findOne({ where: { id: turnoIdNum }, relations: ['bitacora'] });

    if (turno?.bitacora) {
      const prefijo = rol === 'SUPERVISOR' ? 'El supervisor' : 'El operador';
      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEvento.FIN_RONDA,
        detalle: `${prefijo} finalizó la ronda ${ronda.id}.`,
        operadorId: usuarioId,
      });
    }

    return saved;
  }

  // ===========================================================
  // 🔵 AGREGAR OCURRENCIA (OPERADOR o SUPERVISOR)
  // ===========================================================
  async agregarOcurrencia(
    rondaId: string,
    dto: CreateOcurrenciaDto,
    usuarioId?: string,
    rol?: string,
  ) {
    const ronda = await this.rondaRepo.findOne({ where: { id: rondaId } });
    if (!ronda) throw new NotFoundException('Ronda no encontrada.');

    if (ronda.estado !== EstadoRonda.EN_CURSO)
      throw new BadRequestException('Solo se pueden agregar ocurrencias a rondas activas.');

    const ocurrenciaData: DeepPartial<Ocurrencia> = {
      ...dto,
      rondaId,
    };
    const ocurrencia = this.ocurrenciaRepo.create(ocurrenciaData);
    const saved = await this.ocurrenciaRepo.save(ocurrencia);

    // actualizar resumen
    const resumen = await this.resumenRepo.findOne({ where: { rondaId } });
    if (resumen) {
      resumen.ocurrencias = (resumen.ocurrencias || 0) + 1;
      await this.resumenRepo.save(resumen);
    }

    // evento bitácora
    const turnoIdNum = Number(ronda.turnoId);
    const turno = isNaN(turnoIdNum)
      ? null
      : await this.turnoRepo.findOne({ where: { id: turnoIdNum }, relations: ['bitacora'] });

    if (turno?.bitacora) {
      const prefijo = rol === 'SUPERVISOR' ? 'El supervisor' : 'El operador';
      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEvento.NUEVA_INCIDENCIA,
        detalle: `${prefijo} registró una ocurrencia en la ronda ${ronda.id}.`,
        operadorId: usuarioId ?? ronda.operadorId,
      });
    }

    return saved;
  }

  // ===========================================================
  // 📸 SUBIR FOTOS (OPERADOR o SUPERVISOR)
  // ===========================================================
  async subirFotos(
    rondaId: string,
    archivos: Express.Multer.File[],
    usuarioId?: string,
    rol?: string,
  ) {
    const uploadDir = path.join(process.cwd(), 'uploads', 'rondas', rondaId);
    fs.mkdirSync(uploadDir, { recursive: true });

    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
    const fotos: Foto[] = [];

    for (const file of archivos) {
      const safeName = `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
      const dest = path.join(uploadDir, safeName);
      try {
        if (!file.mimetype.startsWith('image/'))
          throw new BadRequestException('Solo se permiten imágenes.');
        if (file.size > 5 * 1024 * 1024)
          throw new BadRequestException('Máximo 5 MB por imagen.');

        fs.writeFileSync(dest, file.buffer);
        const url = `${baseUrl}/uploads/rondas/${rondaId}/${safeName}`;

        const fotoData: DeepPartial<Foto> = {
          rondaId,
          filename: safeName,
          url,
        };
        const foto = this.fotoRepo.create(fotoData);
        await this.fotoRepo.save(foto);
        fotos.push(foto);
      } catch (err) {
        if (fs.existsSync(dest)) fs.unlinkSync(dest);
        throw new InternalServerErrorException('Error al guardar imagen.');
      }
    }

    // registrar evento en bitácora
    const ronda = await this.rondaRepo.findOne({ where: { id: rondaId } });
    if (!ronda) throw new NotFoundException('Ronda no encontrada.');

    const turnoIdNum = Number(ronda.turnoId);
    const turno = isNaN(turnoIdNum)
      ? null
      : await this.turnoRepo.findOne({ where: { id: turnoIdNum }, relations: ['bitacora'] });

    if (turno?.bitacora) {
      const prefijo = rol === 'SUPERVISOR' ? 'El supervisor' : 'El operador';
      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEvento.SUBIR_EVIDENCIA,
        detalle: `${prefijo} subió ${fotos.length} foto(s) a la ronda ${rondaId}.`,
        operadorId: usuarioId ?? ronda.operadorId,
      });
    }

    return fotos;
  }

  // ===========================================================
  // 📜 HISTORIAL Y DETALLE
  // ===========================================================
  async getResumenHistorial(usuarioId: string, page = 1, limit = 10) {
    // buscar rondas donde fue operador o supervisor (OR)
    const [items, total] = await this.resumenRepo.findAndCount({
      where: [{ operadorId: usuarioId }, { supervisorId: usuarioId }],
      order: { fechaInicio: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { items, total, page, limit };
  }

  async getRondaDetalle(rondaId: string, usuarioId: string, isSupervisor = false) {
    const ronda = await this.rondaRepo.findOne({ where: { id: rondaId } });
    if (!ronda) throw new NotFoundException('Ronda no encontrada.');

    const autorizado =
      isSupervisor || ronda.operadorId === usuarioId || ronda.supervisorId === usuarioId;
    if (!autorizado) throw new BadRequestException('No autorizado para ver esta ronda.');

    const ocurrencias = await this.ocurrenciaRepo.find({ where: { rondaId } });
    const fotos = await this.fotoRepo.find({ where: { rondaId } });

    return { ronda, ocurrencias, fotos };
  }

  // ===========================================================
  // 📥 DESCARGAR FOTO
  // ===========================================================
  async descargarFoto(rondaId: string, fotoId: string, requestingUserRole: string) {
    if (!['SUPERVISOR', 'ADMIN'].includes(requestingUserRole))
      throw new BadRequestException('No autorizado para descargar fotos.');

    const foto = await this.fotoRepo.findOne({ where: { id: fotoId, rondaId } });
    if (!foto) throw new NotFoundException('Foto no encontrada.');

    const filePath = path.join(process.cwd(), 'uploads', 'rondas', rondaId, foto.filename);
    if (!fs.existsSync(filePath)) throw new NotFoundException('Archivo no encontrado.');

    return filePath;
  }
}
