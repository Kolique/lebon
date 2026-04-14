import { Controller, Get, Injectable, Module, Param, Patch, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './notification.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { AuthModule } from '../auth/auth.module';

@Injectable()
export class NotificationsService {
  constructor(@InjectRepository(Notification) private readonly repo: Repository<Notification>) {}

  list(userId: string): Promise<Notification[]> {
    return this.repo.find({ where: { userId }, order: { sentAt: 'DESC' }, take: 100 });
  }

  async markRead(userId: string, id: string): Promise<{ ok: true }> {
    await this.repo.update({ id, userId }, { readAt: new Date() });
    return { ok: true };
  }

  async record(data: {
    userId: string;
    searchId: string | null;
    listingId: string;
    channel: string;
  }): Promise<Notification | null> {
    try {
      const n = this.repo.create(data);
      return await this.repo.save(n);
    } catch {
      return null; // unique constraint -> already sent
    }
  }
}

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly svc: NotificationsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.svc.list(user.id);
  }

  @Patch(':id/read')
  markRead(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.svc.markRead(user.id, id);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Notification]), AuthModule],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService, TypeOrmModule],
})
export class NotificationsModule {}
