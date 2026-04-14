import { Injectable, Logger } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';

interface TokenPayload { sub: string; email: string }

@Injectable()
@WebSocketGateway({ cors: { origin: '*' }, path: '/ws' })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(RealtimeGateway.name);
  private readonly userSockets = new Map<string, Set<string>>();

  constructor(private readonly jwt: JwtService) {}

  handleConnection(client: Socket): void {
    const token = (client.handshake.auth?.token as string | undefined)
      ?? (client.handshake.query?.token as string | undefined);
    if (!token) {
      client.disconnect();
      return;
    }
    try {
      const payload = this.jwt.verify<TokenPayload>(token);
      const userId = payload.sub;
      client.data.userId = userId;
      client.join(`user:${userId}`);
      const set = this.userSockets.get(userId) ?? new Set();
      set.add(client.id);
      this.userSockets.set(userId, set);
      this.logger.log(`WS connected user=${userId}`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket): void {
    const uid = client.data.userId as string | undefined;
    if (!uid) return;
    const set = this.userSockets.get(uid);
    if (set) {
      set.delete(client.id);
      if (!set.size) this.userSockets.delete(uid);
    }
  }

  emitToUser(userId: string, event: string, payload: unknown): void {
    this.server.to(`user:${userId}`).emit(event, payload);
  }
}
