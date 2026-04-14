import {
  Body, Controller, Injectable, Logger, Module, Post, UseGuards,
} from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue, BullModule } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Listing } from '../listings/listing.entity';
import { InternalKeyGuard } from '../common/internal-key.guard';
import { ScoringModule } from '../scoring/scoring.module';
import { ScoringService } from '../scoring/scoring.service';
import { ALERTS_QUEUE } from '../alerts/alerts.constants';

export interface IncomingListing {
  sourceSite: string;
  externalId: string;
  listingUrl: string;
  title: string;
  description?: string | null;
  brand?: string | null;
  model?: string | null;
  version?: string | null;
  year?: number | null;
  km?: number | null;
  price?: number | null;
  fuel?: string | null;
  transmission?: string | null;
  hp?: number | null;
  vehicleType?: string | null;
  doors?: number | null;
  seats?: number | null;
  color?: string | null;
  city?: string | null;
  postalCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  sellerType?: string | null;
  firstOwner?: boolean | null;
  serviceHistory?: boolean | null;
  critairClass?: string | null;
  equipment?: string[] | null;
  images?: string[] | null;
  postedAt?: string | null;
  fingerprint?: string | null;
}

@Injectable()
export class IngestService {
  private readonly logger = new Logger(IngestService.name);

  constructor(
    @InjectRepository(Listing) private readonly repo: Repository<Listing>,
    private readonly scoring: ScoringService,
    @InjectQueue(ALERTS_QUEUE) private readonly alertsQueue: Queue,
  ) {}

  async ingest(items: IncomingListing[]): Promise<{ inserted: number; updated: number }> {
    let inserted = 0;
    let updated = 0;

    for (const raw of items) {
      const data: Partial<Listing> = {
        sourceSite: raw.sourceSite,
        externalId: raw.externalId,
        listingUrl: raw.listingUrl,
        title: raw.title,
        description: raw.description ?? null,
        brand: raw.brand ?? null,
        model: raw.model ?? null,
        version: raw.version ?? null,
        year: raw.year ?? null,
        km: raw.km ?? null,
        price: raw.price ?? null,
        fuel: raw.fuel ?? null,
        transmission: raw.transmission ?? null,
        hp: raw.hp ?? null,
        vehicleType: raw.vehicleType ?? null,
        doors: raw.doors ?? null,
        seats: raw.seats ?? null,
        color: raw.color ?? null,
        city: raw.city ?? null,
        postalCode: raw.postalCode ?? null,
        latitude: raw.latitude ?? null,
        longitude: raw.longitude ?? null,
        sellerType: raw.sellerType ?? null,
        firstOwner: raw.firstOwner ?? null,
        serviceHistory: raw.serviceHistory ?? null,
        critairClass: raw.critairClass ?? null,
        equipment: raw.equipment ?? null,
        images: raw.images ?? null,
        postedAt: raw.postedAt ? new Date(raw.postedAt) : null,
        fingerprint: raw.fingerprint ?? null,
        isActive: true,
      };

      const existing = await this.repo.findOne({
        where: { sourceSite: raw.sourceSite, externalId: raw.externalId },
      });

      let saved: Listing;
      if (existing) {
        Object.assign(existing, data);
        saved = await this.repo.save(existing);
        updated += 1;
      } else {
        saved = await this.repo.save(this.repo.create(data));
        inserted += 1;
      }

      // Score
      try {
        const result = await this.scoring.score(saved);
        saved.dealScore = result.dealScore;
        saved.dealCategory = result.dealCategory;
        saved.marketPriceEstimate = result.marketPriceEstimate;
        saved.pros = result.pros;
        saved.cons = result.cons;
        await this.repo.save(saved);
      } catch (err) {
        this.logger.warn(`Scoring failed for listing ${saved.id}: ${String(err)}`);
      }

      // Enqueue only new ones for alerts
      if (!existing) {
        await this.alertsQueue.add(
          'new-listing',
          { listingId: saved.id },
          { attempts: 3, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: 100, removeOnFail: 100 },
        );
      }
    }

    return { inserted, updated };
  }
}

@Controller('ingest')
export class IngestController {
  constructor(private readonly svc: IngestService) {}

  @Post('listings')
  @UseGuards(InternalKeyGuard)
  ingest(@Body() body: { items: IncomingListing[] }) {
    return this.svc.ingest(body.items ?? []);
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([Listing]),
    ScoringModule,
    BullModule.registerQueue({ name: ALERTS_QUEUE }),
  ],
  controllers: [IngestController],
  providers: [IngestService],
  exports: [IngestService],
})
export class IngestModule {}
