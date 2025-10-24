import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class NotificacionesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private usuariosConectados = new Map<number, string>(); // userId -> socketId

  // notificaciones.gateway.ts
  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId;
    if (!userId) {
      console.log('❌ Usuario sin ID, conexión rechazada');
      client.disconnect();
      return;
    }
    this.usuariosConectados.set(Number(userId), client.id);
    console.log(`✅ Usuario conectado: ${userId} (${client.id})`);
  }


  handleDisconnect(client: Socket) {
    const userId = [...this.usuariosConectados.entries()]
      .find(([_, socketId]) => socketId === client.id)?.[0];

    if (userId) {
      this.usuariosConectados.delete(userId);
      console.log(`🔴 Usuario desconectado: ${userId}`);
    }
  }

  enviarNotificacion(userId: number, notificacion: any) {
    const socketId = this.usuariosConectados.get(userId); if (socketId) {
      this.server.to(socketId).emit('notificacion', notificacion);
      console.log(`📨 Notificación enviada a usuario ${userId}`);
    } else {
      console.log(`⚠️ Usuario ${userId} no está conectado`);
    }
  }
}
