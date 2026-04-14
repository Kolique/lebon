import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';

import { AuthModule } from './auth/auth.module';
import { SearchesModule } from './searches/searches.module';
import { ListingsModule } from './listings/listings.module';
import { FavoritesModule } from './favorites/favorites.module';
import { NotificationsModule } from './notifications/notifications.module';
import { IngestModule } from './ingest/ingest.module';
import { AlertsModule } from './alerts/alerts.module';
import { ScoringModule } from './scoring/scoring.module';
import { RealtimeModule } from './realtime/realtime.module';
import { PushModule } from './push/push.module';
import { HealthController } from './health.controller';

import { User } from './auth/user.entity';
import { Search } from './searches/search.entity';
import { Listing } from './listings/listing.entity';
import { Favorite } from './favorites/favorite.entity';
import { HiddenListing } from './listings/hidden-listing.entity';
import { SeenListing } from './listings/seen-listing.entity';
import { Notification } from './notifications/notification.entity';
import { PushSubscription } from './push/push-subscription.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [
        User,
        Search,
        Listing,
        Favorite,
        HiddenListing,
        SeenListing,
        Notification,
        PushSubscription,
      ],
      synchronize: false,
      autoLoadEntities: false,
    }),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT ?? 6379),
      },
    }),
    AuthModule,
    SearchesModule,
    ListingsModule,
    FavoritesModule,
    NotificationsModule,
    ScoringModule,
    IngestModule,
    AlertsModule,
    RealtimeModule,
    PushModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
