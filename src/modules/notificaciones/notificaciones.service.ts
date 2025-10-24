import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Notificacion } from './entities/notificacion.entity';
import { NotificacionesGateway } from './notificaciones.gateway';
import { User } from '../users/entities/user.entity';

@Injectable()
export class NotificacionesService {
  constructor(
    @InjectRepository(Notificacion)
    private readonly repo: Repository<Notificacion>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly gateway: NotificacionesGateway,
  ) {}

  /**
   * 🔹 Envía una notificación y la emite por WebSocket
   */
  async enviarNotificacion({
    titulo,
    mensaje,
    tipo,
    destinatarios,
  }: {
    titulo: string;
    mensaje: string;
    tipo: 'TURNO' | 'INCIDENCIA';
    destinatarios: number[] | User[];
  }) {
    // Si solo se envían los IDs, los buscamos en BD
    let users: User[];
    if (typeof destinatarios[0] === 'number') {
      users = await this.userRepo.find({ where: { id: In(destinatarios as number[]) } });
    } else {
      users = destinatarios as User[];
    }

    const notificaciones: Notificacion[] = [];

    for (const dest of users) {
      const notif = this.repo.create({
        titulo,
        mensaje,
        tipo,
        destinatario: dest,
        leido: false,
      });
      await this.repo.save(notif);
      notificaciones.push(notif);

      // Emitir la notificación por WebSocket
      this.gateway.enviarNotificacion(dest.id, notif);
    }

    return {
      message: `📨 ${notificaciones.length} notificaciones enviadas correctamente.`,
      data: notificaciones,
    };
  }

  /**
   * 🔹 Listar todas las notificaciones de un usuario
   */
  async listarPorUsuario(userId: number) {
    return this.repo.find({
      where: { destinatario: { id: userId } },
      relations: ['destinatario'],
      order: { id: 'DESC' },
    });
  }

  /**
   * 🔹 Marcar notificación como leída
   */
  async marcarComoLeida(id: number) {
    const notif = await this.repo.findOne({ where: { id } });
    if (!notif) throw new NotFoundException('Notificación no encontrada');

    notif.leido = true;
    return this.repo.save(notif);
  }

  /**
   * 🔹 Eliminar una notificación
   */
  async eliminar(id: number) {
    const notif = await this.repo.findOne({ where: { id } });
    if (!notif) throw new NotFoundException('Notificación no encontrada');

    await this.repo.remove(notif);
    return { message: '🗑️ Notificación eliminada correctamente' };
  }
}
