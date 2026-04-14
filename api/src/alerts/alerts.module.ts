import { Injectable, Logger, Module } from '@nestjs/common';
import { BullModule, Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Job } from 'bullmq';
import { Repository } from 'typeorm';
import { Resend } from 'resend';
import { Listing } from '../listings/listing.entity';
import { Search } from '../searches/search.entity';
import { User } from '../auth/user.entity';
import { ALERTS_QUEUE } from './alerts.constants';
import { ListingsService } from '../listings/listings.service';
import { ListingsModule } from '../listings/listings.module';
import { SearchesModule } from '../searches/searches.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { NotificationsService } from '../notifications/notifications.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { PushModule } from '../push/push.module';
import { PushService } from '../push/push.module';

const CATEGORY_RANK: Record<string, number> = { overpriced: 0, fair: 1, good: 2, excellent: 3 };

function minRank(min: string): number {
  if (min === 'any') return 0;
  if (min === 'excellent') return 3;
  return 2; // good
}

@Injectable()
@Processor(ALERTS_QUEUE)
export class AlertsWorker extends WorkerHost {
  private readonly logger = new Logger(AlertsWorker.name);
  private readonly resend: Resend | null;

  constructor(
    @InjectRepository(Listing) private readonly listings: Repository<Listing>,
    @InjectRepository(Search) private readonly searches: Repository<Search>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly listingsService: ListingsService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeGateway,
    private readonly push: PushService,
  ) {
    super();
    const key = process.env.RESEND_API_KEY;
    this.resend = key ? new Resend(key) : null;
  }

  async process(job: Job<{ listingId: string }>): Promise<void> {
    const listing = await this.listings.findOne({ where: { id: job.data.listingId } });
    if (!listing) return;

    const activeSearches = await this.searches.find({ where: { alertActive: true } });
    if (!activeSearches.length) return;

    for (const search of activeSearches) {
      const matches = await this.listingsService.matchesSearch(listing, {
        brand: search.brand, model: search.model,
        yearMin: search.yearMin, yearMax: search.yearMax,
        kmMax: search.kmMax, priceMin: search.priceMin, priceMax: search.priceMax,
        fuelTypes: search.fuelTypes, transmission: search.transmission,
        hpMin: search.hpMin, hpMax: search.hpMax,
        vehicleTypes: search.vehicleTypes, city: search.city,
      });
      if (!matches) continue;

      if (search.alertMaxPrice && (listing.price ?? 0) > search.alertMaxPrice) continue;

      const rank = CATEGORY_RANK[listing.dealCategory ?? 'fair'] ?? 1;
      if (rank < minRank(search.alertMinScore)) continue;

      if (search.alertMaxAgeMinutes && listing.postedAt) {
        const ageMin = (Date.now() - new Date(listing.postedAt).getTime()) / 60000;
        if (ageMin > search.alertMaxAgeMinutes) continue;
      }

      const user = await this.users.findOne({ where: { id: search.userId } });
      if (!user) continue;

      const channels = search.alertChannels ?? ['inapp'];

      for (const channel of channels) {
        const recorded = await this.notifications.record({
          userId: user.id, searchId: search.id, listingId: listing.id, channel,
        });
        if (!recorded) continue;

        try {
          if (channel === 'inapp') {
            this.realtime.emitToUser(user.id, 'notification', {
              id: recorded.id,
              listing: { id: listing.id, title: listing.title, price: listing.price, dealScore: listing.dealScore, dealCategory: listing.dealCategory, images: listing.images },
              searchName: search.name,
              sentAt: recorded.sentAt,
            });
          } else if (channel === 'push') {
            await this.push.sendToUser(user.id, {
              title: `🔥 ${this.categoryEmoji(listing.dealCategory)} ${listing.title}`,
              body: `${listing.price?.toLocaleString('fr-FR')} € · ${search.name}`,
              url: `${process.env.FRONTEND_URL ?? ''}/listing/${listing.id}`,
            });
          } else if (channel === 'email' && this.resend) {
            await this.resend.emails.send({
              from: process.env.RESEND_FROM ?? 'AutoDeals <noreply@autodeals.local>',
              to: user.email,
              subject: `${this.categoryEmoji(listing.dealCategory)} Nouvelle affaire : ${listing.title}`,
              html: this.emailHtml(listing, search.name),
            });
          }
        } catch (err) {
          this.logger.warn(`Dispatch failed channel=${channel} user=${user.id}: ${String(err)}`);
        }
      }
    }
  }

  private categoryEmoji(cat: string | null): string {
    if (cat === 'excellent') return '🔥';
    if (cat === 'good') return '✅';
    if (cat === 'fair') return '⚖️';
    return '❌';
  }

  private emailHtml(listing: Listing, searchName: string): string {
    const url = `${process.env.FRONTEND_URL ?? ''}/listing/${listing.id}`;
    const img = listing.images?.[0] ?? '';
    return `
      <div style="font-family:system-ui,sans-serif;max-width:600px;margin:auto;background:#111;color:#eee;padding:24px;border-radius:12px">
        <h1 style="color:#FF6B35;margin:0 0 8px">Nouvelle affaire détectée</h1>
        <p style="margin:0 0 16px;color:#aaa">Alerte : <strong>${escape(searchName)}</strong></p>
        ${img ? `<img src="${escape(img)}" alt="" style="width:100%;border-radius:8px;margin-bottom:16px"/>` : ''}
        <h2 style="margin:0 0 8px">${escape(listing.title)}</h2>
        <p style="font-size:22px;font-weight:700;color:#FF6B35;margin:0 0 12px">${listing.price?.toLocaleString('fr-FR')} €</p>
        <p style="margin:0 0 16px;color:#ccc">
          ${listing.year ?? ''} · ${(listing.km ?? 0).toLocaleString('fr-FR')} km · ${escape(listing.city ?? '')}
          · <strong>Score ${listing.dealScore ?? '?'}/100</strong>
        </p>
        <a href="${url}" style="display:inline-block;background:#FF6B35;color:white;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">Voir l'annonce →</a>
      </div>
    `;
  }
}

function escape(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

@Module({
  imports: [
    BullModule.registerQueue({ name: ALERTS_QUEUE }),
    TypeOrmModule.forFeature([Listing, Search, User]),
    ListingsModule,
    SearchesModule,
    NotificationsModule,
    RealtimeModule,
    PushModule,
  ],
  providers: [AlertsWorker],
})
export class AlertsModule {}
