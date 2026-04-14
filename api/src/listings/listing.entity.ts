import {
  Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, Unique, UpdateDateColumn,
} from 'typeorm';

@Entity('listings')
@Unique('listings_source_external_unique', ['sourceSite', 'externalId'])
export class Listing {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'source_site' })
  sourceSite!: string;

  @Column({ name: 'external_id' })
  externalId!: string;

  @Column({ name: 'listing_url' })
  listingUrl!: string;

  @Column()
  title!: string;

  @Column({ nullable: true, type: 'text' }) description!: string | null;
  @Column({ nullable: true, type: 'text' }) brand!: string | null;
  @Column({ nullable: true, type: 'text' }) model!: string | null;
  @Column({ nullable: true, type: 'text' }) version!: string | null;

  @Column({ nullable: true, type: 'int' }) year!: number | null;
  @Column({ nullable: true, type: 'int' }) km!: number | null;
  @Column({ nullable: true, type: 'int' }) price!: number | null;

  @Column({ nullable: true, type: 'text' }) fuel!: string | null;
  @Column({ nullable: true, type: 'text' }) transmission!: string | null;
  @Column({ nullable: true, type: 'int' }) hp!: number | null;
  @Column({ name: 'vehicle_type', nullable: true, type: 'text' }) vehicleType!: string | null;
  @Column({ nullable: true, type: 'int' }) doors!: number | null;
  @Column({ nullable: true, type: 'int' }) seats!: number | null;
  @Column({ nullable: true, type: 'text' }) color!: string | null;

  @Column({ nullable: true, type: 'text' }) city!: string | null;
  @Column({ name: 'postal_code', nullable: true, type: 'text' }) postalCode!: string | null;
  @Column({ type: 'float', nullable: true }) latitude!: number | null;
  @Column({ type: 'float', nullable: true }) longitude!: number | null;

  @Column({ name: 'seller_type', nullable: true, type: 'text' }) sellerType!: string | null;
  @Column({ name: 'first_owner', nullable: true, type: 'boolean' }) firstOwner!: boolean | null;
  @Column({ name: 'service_history', nullable: true, type: 'boolean' }) serviceHistory!: boolean | null;
  @Column({ name: 'critair_class', nullable: true, type: 'text' }) critairClass!: string | null;

  @Column({ type: 'text', array: true, nullable: true }) equipment!: string[] | null;
  @Column({ type: 'text', array: true, nullable: true }) images!: string[] | null;

  @Column({ name: 'posted_at', nullable: true, type: 'timestamptz' }) postedAt!: Date | null;
  @CreateDateColumn({ name: 'scraped_at' }) scrapedAt!: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt!: Date;
  @Column({ name: 'is_active', default: true }) isActive!: boolean;

  @Column({ name: 'deal_score', nullable: true, type: 'int' }) dealScore!: number | null;
  @Column({ name: 'deal_category', nullable: true, type: 'text' }) dealCategory!: string | null;
  @Column({ name: 'market_price_estimate', nullable: true, type: 'int' }) marketPriceEstimate!: number | null;
  @Column({ type: 'text', array: true, nullable: true }) pros!: string[] | null;
  @Column({ type: 'text', array: true, nullable: true }) cons!: string[] | null;

  @Index()
  @Column({ nullable: true, type: 'text' })
  fingerprint!: string | null;
}
