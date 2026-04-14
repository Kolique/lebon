import { Entity, PrimaryColumn } from 'typeorm';

@Entity('hidden_listings')
export class HiddenListing {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @PrimaryColumn({ name: 'listing_id', type: 'uuid' })
  listingId!: string;
}
