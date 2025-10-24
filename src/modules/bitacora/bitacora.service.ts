import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Bitacora } from './entities/bitacora.entity';
import { BitacoraEvento } from './entities/bitacora-evento.entity';
import { CreateBitacoraDto } from './dto/create-bitacora.dto';
import { FilterBitacoraDto } from './dto/filter-bitacora.dto';
import { TipoEvento } from './enums/tipo-evento.enum';
import { User } from '../users/entities/user.entity';

@Injectable()
export class BitacoraService {
    constructor(
        @InjectRepository(Bitacora)
        private readonly bitacoraRepo: Repository<Bitacora>,

        @InjectRepository(BitacoraEvento)
        private readonly eventoRepo: Repository<BitacoraEvento>,

        @InjectRepository(User)
        private readonly userRepo: Repository<User>,
    ) { }

    /** 🟢 Crear una nueva bitácora */
    async crear(dto: CreateBitacoraDto) {
        const responsable = await this.userRepo.findOne({
            where: { id: +dto.responsableId },
        });

        if (!responsable) throw new NotFoundException('Usuario no encontrado');

        const nueva = this.bitacoraRepo.create({
            titulo: dto.titulo,
            descripcion: dto.descripcion,
            responsable,
        });
        return this.bitacoraRepo.save(nueva);
    }

    /** 🟡 Registrar un evento dentro de una bitácora existente */
    async registrarEvento({
        bitacoraId,
        tipo,
        detalle,
        operadorId,
    }: {
        bitacoraId: string;
        tipo: TipoEvento;
        detalle: string;
        operadorId: string;
    }) {
        const bitacora = await this.bitacoraRepo.findOne({ where: { id: bitacoraId } });
        if (!bitacora) throw new NotFoundException('Bitácora no encontrada');

        const operador = await this.userRepo.findOne({ where: { id: +operadorId } });
        if (!operador) throw new NotFoundException('Operador no encontrado');

        const evento = this.eventoRepo.create({
            bitacora,
            tipo,
            detalle,
            operador,
        });
        return this.eventoRepo.save(evento);
    }

    /** 🔵 Listar eventos con filtros opcionales */
    async listar(filtro?: FilterBitacoraDto) {
        const where: any = {};

        if (filtro?.tipoEvento) where.tipo = filtro.tipoEvento;
        if (filtro?.desde && filtro?.hasta)
            where.fechaRegistro = Between(
                new Date(filtro.desde),
                new Date(filtro.hasta),
            );

        return this.eventoRepo.find({
            where,
            relations: ['bitacora', 'operador'],
            order: { fechaRegistro: 'DESC' },
        });
    }

    /** 🟣 Ver detalle completo de una bitácora con sus eventos */
    async detalle(bitacoraId: string) {
        const bitacora = await this.bitacoraRepo.findOne({
            where: { id: bitacoraId },
            relations: ['responsable', 'eventos', 'eventos.operador'],
        });

        if (!bitacora) throw new NotFoundException('Bitácora no encontrada');
        return bitacora;
    }
}
