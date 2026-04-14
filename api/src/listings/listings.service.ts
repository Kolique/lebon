import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from './listing.entity';
import { HiddenListing } from './hidden-listing.entity';
import { SeenListing } from './seen-listing.entity';

export interface ListingsQuery {
  brand?: string;
  model?: string;
  yearMin?: number;
  yearMax?: number;
  kmMax?: number;
  priceMin?: number;
  priceMax?: number;
  fuel?: string;
  transmission?: string;
  vehicleType?: string;
  city?: string;
  dealCategory?: string;
  source?: string;
  limit?: number;
  cursor?: string; // iso date of last posted_at
  sort?: 'score' | 'recent' | 'price_asc' | 'price_desc';
}

@Injectable()
export class ListingsService {
  constructor(
    @InjectRepository(Listing) private readonly repo: Repository<Listing>,
    @InjectRepository(HiddenListing) private readonly hidden: Repository<HiddenListing>,
    @InjectRepository(SeenListing) private readonly seen: Repository<SeenListing>,
  ) {}

  async query(userId: string | null, q: ListingsQuery): Promise<{ items: Listing[]; nextCursor: string | null }> {
    const qb = this.repo.createQueryBuilder('l').where('l.is_active = true');

    if (userId) {
      qb.andWhere(
        'NOT EXISTS (SELECT 1 FROM hidden_listings h WHERE h.user_id = :uid AND h.listing_id = l.id)',
        { uid: userId },
      );
    }

    if (q.brand) qb.andWhere('LOWER(l.brand) = LOWER(:brand)', { brand: q.brand });
    if (q.model) qb.andWhere('LOWER(l.model) = LOWER(:model)', { model: q.model });
    if (q.yearMin) qb.andWhere('l.year >= :yearMin', { yearMin: q.yearMin });
    if (q.yearMax) qb.andWhere('l.year <= :yearMax', { yearMax: q.yearMax });
    if (q.kmMax) qb.andWhere('l.km <= :kmMax', { kmMax: q.kmMax });
    if (q.priceMin) qb.andWhere('l.price >= :priceMin', { priceMin: q.priceMin });
    if (q.priceMax) qb.andWhere('l.price <= :priceMax', { priceMax: q.priceMax });
    if (q.fuel) qb.andWhere('l.fuel = :fuel', { fuel: q.fuel });
    if (q.transmission) qb.andWhere('l.transmission = :tr', { tr: q.transmission });
    if (q.vehicleType) qb.andWhere('l.vehicle_type = :vt', { vt: q.vehicleType });
    if (q.city) qb.andWhere('LOWER(l.city) = LOWER(:city)', { city: q.city });
    if (q.dealCategory) qb.andWhere('l.deal_category = :dc', { dc: q.dealCategory });
    if (q.source) qb.andWhere('l.source_site = :src', { src: q.source });

    const sort = q.sort ?? 'score';
    if (sort === 'score') {
      qb.orderBy('l.deal_score', 'DESC', 'NULLS LAST').addOrderBy('l.posted_at', 'DESC', 'NULLS LAST');
    } else if (sort === 'recent') {
      qb.orderBy('l.posted_at', 'DESC', 'NULLS LAST');
    } else if (sort === 'price_asc') {
      qb.orderBy('l.price', 'ASC', 'NULLS LAST');
    } else {
      qb.orderBy('l.price', 'DESC', 'NULLS LAST');
    }

    const limit = Math.min(Math.max(q.limit ?? 24, 1), 100);
    qb.limit(limit + 1);

    if (q.cursor && sort === 'recent') {
      qb.andWhere('l.posted_at < :cursor', { cursor: new Date(q.cursor) });
    }

    const rows = await qb.getMany();
    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit);
    const nextCursor = hasMore && sort === 'recent' ? items[items.length - 1]?.postedAt?.toISOString() ?? null : null;
    return { items, nextCursor };
  }

  async findById(id: string): Promise<Listing> {
    const l = await this.repo.findOne({ where: { id } });
    if (!l) throw new NotFoundException();
    return l;
  }

  async matchesSearch(listing: Listing, filters: {
    brand?: string | null; model?: string | null;
    yearMin?: number | null; yearMax?: number | null;
    kmMax?: number | null; priceMin?: number | null; priceMax?: number | null;
    fuelTypes?: string[] | null; transmission?: string[] | null;
    hpMin?: number | null; hpMax?: number | null;
    vehicleTypes?: string[] | null; city?: string | null;
  }): Promise<boolean> {
    const match = (a?: string | null, b?: string | null) =>
      !a || !b || a.toLowerCase() === b.toLowerCase();
    if (filters.brand && !match(filters.brand, listing.brand)) return false;
    if (filters.model && !match(filters.model, listing.model)) return false;
    if (filters.yearMin && (listing.year ?? 0) < filters.yearMin) return false;
    if (filters.yearMax && (listing.year ?? 0) > filters.yearMax) return false;
    if (filters.kmMax && (listing.km ?? 0) > filters.kmMax) return false;
    if (filters.priceMin && (listing.price ?? 0) < filters.priceMin) return false;
    if (filters.priceMax && (listing.price ?? 0) > filters.priceMax) return false;
    if (filters.fuelTypes?.length && listing.fuel && !filters.fuelTypes.includes(listing.fuel)) return false;
    if (filters.transmission?.length && listing.transmission && !filters.transmission.includes(listing.transmission)) return false;
    if (filters.hpMin && (listing.hp ?? 0) < filters.hpMin) return false;
    if (filters.hpMax && (listing.hp ?? 0) > filters.hpMax) return false;
    if (filters.vehicleTypes?.length && listing.vehicleType && !filters.vehicleTypes.includes(listing.vehicleType)) return false;
    return true;
  }

  async markSeen(userId: string, listingId: string): Promise<void> {
    await this.seen
      .createQueryBuilder()
      .insert()
      .values({ userId, listingId })
      .orIgnore()
      .execute();
  }

  async hide(userId: string, listingId: string): Promise<void> {
    await this.hidden
      .createQueryBuilder()
      .insert()
      .values({ userId, listingId })
      .orIgnore()
      .execute();
  }

  async compare(ids: string[]): Promise<Listing[]> {
    if (!ids.length) return [];
    return this.repo.createQueryBuilder('l').where('l.id IN (:...ids)', { ids }).getMany();
  }
}
