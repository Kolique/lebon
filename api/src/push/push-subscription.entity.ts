import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

@Entity('push_subscriptions')
@Unique(['userId', 'endpoint'])
export class PushSubscription {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id' })
  userId!: string;

  @Column()
  endpoint!: string;

  @Column()
  p256dh!: string;

  @Column()
  auth!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
