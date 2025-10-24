import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
  ) {}

  // ===========================================================
  // 🟢 CREAR RONDA
  // ===========================================================
  async crearRonda(createDto: CreateRondaDto, operadorId: string, operadorNombre: string) {
    const { turnoId } = createDto;

    // validar existencia de ronda abierta por operador
    const abierta = await this.rondaRepo.findOne({
      where: { operadorId, estado: EstadoRonda.EN_CURSO },
    });
    if (abierta) {
      throw new BadRequestException('Ya tienes una ronda en curso.');
    }

    // convertir turnoId (string) a número para buscar turno (Turno.id es number)
    const turnoIdNum = Number(turnoId);
    if (isNaN(turnoIdNum)) throw new BadRequestException('El turnoId debe ser numérico.');

    const turno = await this.turnoRepo.findOne({
      where: { id: turnoIdNum },
      relations: ['bitacora'],
    });
    if (!turno) throw new NotFoundException('Turno no encontrado.');

    // crear Ronda (guardamos turnoId como string porque tu entidad Ronda usa string)
    const ronda = this.rondaRepo.create({
      turnoId, // string UUID o string numérico según tu diseño
      operadorId,
      fechaInicio: new Date(),
      estado: EstadoRonda.EN_CURSO,
      herramientasEntregadas: createDto.herramientasEntregadas ?? null,
      lugaresRecorridos: createDto.lugaresRecorridos ?? [],
      ubicacionInicio: createDto.ubicacionInicio ?? null,
    });

    const saved = await this.rondaRepo.save(ronda);

    // crear resumen
    const resumen = this.resumenRepo.create({
      rondaId: saved.id,
      operadorId,
      operadorNombre,
      fechaInicio: saved.fechaInicio,
      estado: saved.estado,
      zonasVisitadas: (saved.lugaresRecorridos || []).length,
      ocurrencias: 0,
    });
    await this.resumenRepo.save(resumen);

    // registrar en bitácora (si existe)
    if (turno.bitacora) {
      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEvento.INICIO_RONDA,
        detalle: `El operador ${operadorNombre} inició una nueva ronda.`,
        operadorId,
      });
    } else {
      // no es bloqueo, solo info
      console.warn(`⚠️ El turno ${turno.id} no tiene bitácora asociada.`);
    }

    return saved;
  }

  // ===========================================================
  // 🟡 FINALIZAR RONDA
  // ===========================================================
  async finalizarRonda(rondaId: string, operadorId: string, ubicacionFin?: string) {
    const ronda = await this.rondaRepo.findOne({ where: { id: rondaId } });
    if (!ronda) throw new NotFoundException('Ronda no encontrada.');
    if (ronda.operadorId !== operadorId)
      throw new BadRequestException('No puedes finalizar una ronda que no es tuya.');
    if (ronda.estado !== EstadoRonda.EN_CURSO)
      throw new BadRequestException('La ronda ya está finalizada o no está en curso.');

    ronda.fechaFin = new Date();
    ronda.ubicacionFin = ubicacionFin ?? null;
    const diffMs = ronda.fechaFin.getTime() - ronda.fechaInicio.getTime();
    ronda.duracionMinutos = Math.round(diffMs / 60000);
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

    // buscar turno y registrar evento si corresponde
    const turnoIdNum = Number(ronda.turnoId);
    const turno = isNaN(turnoIdNum)
      ? null
      : await this.turnoRepo.findOne({ where: { id: turnoIdNum }, relations: ['bitacora'] });

    if (turno?.bitacora) {
      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEvento.FIN_RONDA,
        detalle: `El operador ${operadorId} finalizó la ronda ${ronda.id}.`,
        operadorId,
      });
    }

    return saved;
  }

  // ===========================================================
  // 🔵 AGREGAR OCURRENCIA
  // ===========================================================
  async agregarOcurrencia(rondaId: string, dto: CreateOcurrenciaDto) {
    const ronda = await this.rondaRepo.findOne({ where: { id: rondaId } });
    if (!ronda) throw new NotFoundException('Ronda no encontrada.');
    if (ronda.estado !== EstadoRonda.EN_CURSO)
      throw new BadRequestException('Solo se pueden agregar ocurrencias a una ronda en curso.');

    const ocurrencia = this.ocurrenciaRepo.create({
      ...dto,
      rondaId: ronda.id,
    });
    const saved = await this.ocurrenciaRepo.save(ocurrencia);

    // actualizar resumen
    const resumen = await this.resumenRepo.findOne({ where: { rondaId } });
    if (resumen) {
      resumen.ocurrencias = (resumen.ocurrencias || 0) + 1;
      await this.resumenRepo.save(resumen);
    }

    // registrar en bitácora si turno tiene bitácora
    const turnoIdNum = Number(ronda.turnoId);
    const turno = isNaN(turnoIdNum)
      ? null
      : await this.turnoRepo.findOne({ where: { id: turnoIdNum }, relations: ['bitacora'] });

    if (turno?.bitacora) {
      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEvento.NUEVA_INCIDENCIA,
        detalle: `Se registró una ocurrencia en la ronda ${ronda.id}.`,
        operadorId: ronda.operadorId,
      });
    }

    return saved;
  }

  // ===========================================================
  // 📸 SUBIR FOTOS
  // ===========================================================
  async subirFotos(rondaId: string, archivos: Express.Multer.File[]) {
    const uploadDir = path.join(process.cwd(), 'uploads', 'rondas', rondaId);
    fs.mkdirSync(uploadDir, { recursive: true });

    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
    const fotos: Foto[] = [];

    for (const file of archivos) {
      const safeName = `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
      const dest = path.join(uploadDir, safeName);

      try {
        if (!file.mimetype.startsWith('image/')) {
          throw new BadRequestException('Solo se permiten imágenes');
        }
        if (file.size > 5 * 1024 * 1024) {
          throw new BadRequestException('Máximo 5 MB por imagen');
        }

        fs.writeFileSync(dest, file.buffer);
        const url = `${baseUrl}/uploads/rondas/${rondaId}/${safeName}`;

        const foto = this.fotoRepo.create({
          rondaId,
          filename: safeName,
          url,
        });

        await this.fotoRepo.save(foto);
        fotos.push(foto);
      } catch (err: any) {
        if (fs.existsSync(dest)) fs.unlinkSync(dest);
        console.error('Error guardando foto:', err.message || err);
        throw new InternalServerErrorException('Error al guardar imagen.');
      }
    }

    // obtén ronda y turno para registrar en bitácora
    const ronda = await this.rondaRepo.findOne({ where: { id: rondaId } });
    if (!ronda) throw new NotFoundException('Ronda no encontrada');

    const turnoIdNum = Number(ronda.turnoId);
    const turno = isNaN(turnoIdNum)
      ? null
      : await this.turnoRepo.findOne({ where: { id: turnoIdNum }, relations: ['bitacora'] });

    if (turno?.bitacora) {
      if (!ronda.operadorId) {
        throw new BadRequestException('La ronda no tiene operador asignado');
      }

      await this.bitacoraService.registrarEvento({
        bitacoraId: turno.bitacora.id,
        tipo: TipoEvento.SUBIR_EVIDENCIA,
        detalle: `${fotos.length} fotos subidas a la ronda ${rondaId}.`,
        operadorId: ronda.operadorId,
      });
    }

    return fotos;
  }

  // ===========================================================
  // 📜 HISTORIAL Y DETALLES
  // ===========================================================
  async getResumenHistorial(operadorId: string, page = 1, limit = 10) {
    const [items, total] = await this.resumenRepo.findAndCount({
      where: { operadorId },
      order: { fechaInicio: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { items, total, page, limit };
  }

  async getRondaDetalle(rondaId: string, operadorId: string, isSupervisor = false) {
    const ronda = await this.rondaRepo.findOne({ where: { id: rondaId } });
    if (!ronda) throw new NotFoundException('Ronda no encontrada.');
    if (!isSupervisor && ronda.operadorId !== operadorId)
      throw new BadRequestException('No autorizado para ver esta ronda.');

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

    const foto = await this.fotoRepo.findOne({
      where: { id: fotoId, rondaId },
    });
    if (!foto) throw new NotFoundException('Foto no encontrada.');

    const filePath = path.join(process.cwd(), 'uploads', 'rondas', rondaId, foto.filename);
    if (!fs.existsSync(filePath)) throw new NotFoundException('Archivo no encontrado en disco.');

    return filePath;
  }
}
