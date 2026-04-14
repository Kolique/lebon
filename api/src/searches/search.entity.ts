import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('searches')
export class Search {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'user_id' })
  userId!: string;

  @Column()
  name!: string;

  @Column({ nullable: true, type: 'text' }) brand!: string | null;
  @Column({ nullable: true, type: 'text' }) model!: string | null;
  @Column({ nullable: true, type: 'text' }) version!: string | null;

  @Column({ name: 'year_min', nullable: true, type: 'int' }) yearMin!: number | null;
  @Column({ name: 'year_max', nullable: true, type: 'int' }) yearMax!: number | null;
  @Column({ name: 'km_max', nullable: true, type: 'int' }) kmMax!: number | null;
  @Column({ name: 'price_min', nullable: true, type: 'int' }) priceMin!: number | null;
  @Column({ name: 'price_max', nullable: true, type: 'int' }) priceMax!: number | null;

  @Column({ name: 'fuel_types', type: 'text', array: true, nullable: true }) fuelTypes!: string[] | null;
  @Column({ type: 'text', array: true, nullable: true }) transmission!: string[] | null;
  @Column({ name: 'hp_min', nullable: true, type: 'int' }) hpMin!: number | null;
  @Column({ name: 'hp_max', nullable: true, type: 'int' }) hpMax!: number | null;
  @Column({ name: 'vehicle_types', type: 'text', array: true, nullable: true }) vehicleTypes!: string[] | null;

  @Column({ nullable: true, type: 'text' }) city!: string | null;
  @Column({ name: 'postal_code', nullable: true, type: 'text' }) postalCode!: string | null;
  @Column({ name: 'max_distance_km', nullable: true, type: 'int' }) maxDistanceKm!: number | null;

  @Column({ nullable: true, type: 'int' }) doors!: number | null;
  @Column({ nullable: true, type: 'int' }) seats!: number | null;
  @Column({ nullable: true, type: 'text' }) color!: string | null;

  @Column({ name: 'first_owner_only', default: false }) firstOwnerOnly!: boolean;
  @Column({ name: 'service_history', default: false }) serviceHistory!: boolean;
  @Column({ name: 'non_smoker', default: false }) nonSmoker!: boolean;
  @Column({ name: 'professional_seller_only', default: false }) professionalSellerOnly!: boolean;
  @Column({ name: 'private_seller_only', default: false }) privateSellerOnly!: boolean;
  @Column({ name: 'warranty_required', default: false }) warrantyRequired!: boolean;
  @Column({ name: 'critair_class', nullable: true, type: 'text' }) critairClass!: string | null;
  @Column({ name: 'accident_free', default: false }) accidentFree!: boolean;

  @Column({ type: 'text', array: true, nullable: true }) equipment!: string[] | null;

  @Column({ name: 'alert_active', default: true }) alertActive!: boolean;
  @Column({ name: 'alert_channels', type: 'text', array: true, default: '{email,inapp}' })
  alertChannels!: string[];
  @Column({ name: 'alert_min_score', default: 'good' }) alertMinScore!: string;
  @Column({ name: 'alert_max_price', nullable: true, type: 'int' }) alertMaxPrice!: number | null;
  @Column({ name: 'alert_max_age_minutes', nullable: true, type: 'int' }) alertMaxAgeMinutes!: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
