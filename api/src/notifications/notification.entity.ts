import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, Unique } from 'typeorm';

@Entity('notifications')
@Unique(['userId', 'searchId', 'listingId', 'channel'])
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'user_id' })
  userId!: string;

  @Column({ name: 'search_id', nullable: true, type: 'uuid' })
  searchId!: string | null;

  @Column({ name: 'listing_id', nullable: true, type: 'uuid' })
  listingId!: string | null;

  @Column()
  channel!: string;

  @CreateDateColumn({ name: 'sent_at' })
  sentAt!: Date;

  @Column({ name: 'read_at', nullable: true, type: 'timestamptz' })
  readAt!: Date | null;
}
