import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Evento, TipoEvento } from './entities/evento.entity';
import { CrearEventoDto } from './dto/crear-evento.dto';
import { FiltroEventosDto } from './dto/filtro-eventos.dto';

@Injectable()
export class TrazabilidadService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepo: Repository<Evento>,
  ) {}

  // 👉 Registrar un evento
  async registrarEvento(dto: CrearEventoDto) {
    const evento = this.eventoRepo.create({
      nombreOperador: dto.nombreOperador,
      tipoEvento: dto.tipoEvento,
      nota: dto.nota ?? null,
    });
    return this.eventoRepo.save(evento);
  }

  // 👉 Listar eventos (para supervisor)
  async listarEventos(filtro: FiltroEventosDto) {
    const where: any = {};
    if (filtro.nombreOperador) where.nombreOperador = Like(`%${filtro.nombreOperador}%`);
    if (filtro.tipoEvento) where.tipoEvento = filtro.tipoEvento;

    return this.eventoRepo.find({
      where,
      order: { horaEvento: 'DESC' },
    });
  }

   async obtenerEventos() {
    return this.eventoRepo.find({ order: { horaEvento: 'DESC' } });
  }
}
