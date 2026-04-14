import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Listing } from '../listings/listing.entity';
import { ScoringService } from './scoring.service';

@Module({
  imports: [TypeOrmModule.forFeature([Listing])],
  providers: [ScoringService],
  exports: [ScoringService],
})
export class ScoringModule {}
