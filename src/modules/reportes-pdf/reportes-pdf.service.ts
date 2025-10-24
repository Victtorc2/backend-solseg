import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Ronda } from '../rondas/entities/ronda.entity';
import { Incidencia } from '../incidencias/entities/incidencia.entity';
import PDFDocument from 'pdfkit';
import * as fs from 'fs';
import dayjs from 'dayjs';

@Injectable()
export class ReportesPdfService {
  constructor(
    @InjectRepository(Ronda)
    private readonly rondaRepo: Repository<Ronda>,

    @InjectRepository(Incidencia)
    private readonly incidenciaRepo: Repository<Incidencia>,
  ) {}

  // ====================================================
  // 🟩 GENERAR REPORTE DE RONDAS
  // ====================================================
  async generarReporteRondas(periodo: 'diario' | 'semanal' | 'mensual') {
    const ahora = dayjs();
    let fechaInicio: dayjs.Dayjs;

    switch (periodo) {
      case 'semanal':
        fechaInicio = ahora.subtract(7, 'day');
        break;
      case 'mensual':
        fechaInicio = ahora.subtract(30, 'day');
        break;
      default:
        fechaInicio = ahora.startOf('day');
    }

    const rondas = await this.rondaRepo.find({
      where: {
        fechaInicio: Between(fechaInicio.toDate(), ahora.toDate()),
      },
      relations: ['operador'],
    });

    // Crear carpeta si no existe
    fs.mkdirSync('./uploads/reportes', { recursive: true });

    const nombreArchivo = `reporte_rondas_${periodo}_${ahora.format('YYYY-MM-DD_HH-mm')}.pdf`;
    const ruta = `./uploads/reportes/${nombreArchivo}`;

    // Crear PDF
    const doc = new PDFDocument({ margin: 40 });
    doc.pipe(fs.createWriteStream(ruta));

    this.generarEncabezado(doc, '📋 Reporte de Rondas', periodo);

    rondas.forEach((ronda, i) => {
      doc.fontSize(13).text(`Ronda #${i + 1}`, { underline: true });
      doc.fontSize(11).text(`Operador ID: ${ronda.operadorId}`);
      doc.text(`Estado: ${ronda.estado}`);
      doc.text(`Inicio: ${dayjs(ronda.fechaInicio).format('DD/MM/YYYY HH:mm')}`);
      doc.text(`Fin: ${ronda.fechaFin ? dayjs(ronda.fechaFin).format('DD/MM/YYYY HH:mm') : 'En curso'}`);
      doc.text(`Ubicación inicio: ${ronda.ubicacionInicio ?? 'No registrada'}`);
      doc.text(`Ubicación fin: ${ronda.ubicacionFin ?? 'No registrada'}`);
      doc.text(`Duración (min): ${ronda.duracionMinutos ?? 0}`);
      doc.moveDown();
    });

    doc.end();
    return { message: 'Reporte de rondas generado correctamente ✅', file: ruta };
  }

  // ====================================================
  // 🟦 GENERAR REPORTE DE INCIDENCIAS
  // ====================================================
  async generarReporteIncidencias(periodo: 'diario' | 'semanal' | 'mensual') {
    const ahora = dayjs();
    let fechaInicio: dayjs.Dayjs;

    switch (periodo) {
      case 'semanal':
        fechaInicio = ahora.subtract(7, 'day');
        break;
      case 'mensual':
        fechaInicio = ahora.subtract(30, 'day');
        break;
      default:
        fechaInicio = ahora.startOf('day');
    }

    const incidencias = await this.incidenciaRepo.find({
      where: {
        fechaCreacion: Between(fechaInicio.toDate(), ahora.toDate()),
      },
      relations: ['autor', 'turno'],
    });

    fs.mkdirSync('./uploads/reportes', { recursive: true });

    const nombreArchivo = `reporte_incidencias_${periodo}_${ahora.format('YYYY-MM-DD_HH-mm')}.pdf`;
    const ruta = `./uploads/reportes/${nombreArchivo}`;

    const doc = new PDFDocument({ margin: 40 });
    doc.pipe(fs.createWriteStream(ruta));

    this.generarEncabezado(doc, '📋 Reporte de Incidencias', periodo);

    incidencias.forEach((inc, i) => {
      doc.fontSize(13).text(`Incidencia #${i + 1}`, { underline: true });
      doc.fontSize(11).text(`Título: ${inc.titulo}`);
      doc.text(`Descripción: ${inc.descripcion}`);
      doc.text(`Categoría: ${inc.categoria}`);
      doc.text(`Severidad: ${inc.severidad}`);
      doc.text(`Estado: ${inc.estado}`);
      doc.text(`Autor ID: ${inc.autor?.id}`);
      doc.text(`Rol autor: ${inc.autorRol}`);
      doc.text(`Turno ID: ${inc.turno?.id ?? 'No asignado'}`);
      doc.text(`Fecha creación: ${dayjs(inc.fechaCreacion).format('DD/MM/YYYY HH:mm')}`);
      doc.moveDown();
    });

    doc.end();
    return { message: 'Reporte de incidencias generado correctamente ✅', file: ruta };
  }

  // ====================================================
  // 🔹 Encabezado general del PDF
  // ====================================================
  private generarEncabezado(doc: any, titulo: string, periodo: string) {
    const ahora = dayjs();
    doc.fontSize(18).text(titulo, { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Periodo: ${periodo.toUpperCase()}`);
    doc.text(`Fecha de generación: ${ahora.format('DD/MM/YYYY HH:mm')}`);
    doc.moveDown(1.5);
  }
}
