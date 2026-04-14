import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';

export interface ScoringResult {
  dealScore: number;
  dealCategory: 'excellent' | 'good' | 'fair' | 'overpriced';
  marketPriceEstimate: number | null;
  pros: string[];
  cons: string[];
}

@Injectable()
export class ScoringService {
  constructor(@InjectRepository(Listing) private readonly listings: Repository<Listing>) {}

  async score(l: Listing): Promise<ScoringResult> {
    const pros: string[] = [];
    const cons: string[] = [];

    // 1. Price vs market (40 pts)
    let priceScore = 0;
    let marketMedian: number | null = null;
    if (l.brand && l.model && l.year && l.price) {
      marketMedian = await this.computeMedian(l.brand, l.model, l.year);
      if (marketMedian) {
        const ratio = l.price / marketMedian;
        if (ratio <= 0.8) priceScore = 40;
        else if (ratio <= 0.9) priceScore = 30;
        else if (ratio <= 1.0) priceScore = 20;
        else if (ratio <= 1.1) priceScore = 10;
        else priceScore = 0;
        const diff = Math.round((1 - ratio) * 100);
        if (diff >= 5) pros.push(`Prix ${diff}% sous la moyenne du marché`);
        else if (diff <= -10) cons.push(`Prix ${Math.abs(diff)}% au-dessus du marché`);
      }
    }

    // 2. Km vs age (20 pts)
    let kmScore = 0;
    if (l.year && l.km !== null && l.km !== undefined) {
      const age = Math.max(1, new Date().getFullYear() - l.year);
      const expected = age * 15000;
      if (l.km < 0.7 * expected) {
        kmScore = 20;
        pros.push(`Kilométrage faible (${l.km.toLocaleString('fr-FR')} km)`);
      } else if (l.km < expected) kmScore = 15;
      else if (l.km < 1.3 * expected) kmScore = 10;
      else {
        kmScore = 0;
        cons.push(`Kilométrage élevé pour l'année (${l.km.toLocaleString('fr-FR')} km)`);
      }
    }

    // 3. Equipment (15 pts)
    const equip = l.equipment ?? [];
    const equipScore = Math.min(15, equip.length);
    if (equip.length >= 8) {
      const labels = this.equipmentLabels(equip.slice(0, 3));
      pros.push(`Bien équipé (${labels.join(', ')}...)`);
    } else if (equip.length <= 2) {
      cons.push('Peu d\'équipements mentionnés');
    }

    // 4. Freshness (10 pts)
    let freshScore = 0;
    if (l.postedAt) {
      const minutes = (Date.now() - new Date(l.postedAt).getTime()) / 60000;
      if (minutes < 60) {
        freshScore = 10;
        pros.push('Annonce très fraîche (<1h)');
      } else if (minutes < 360) freshScore = 7;
      else if (minutes < 1440) freshScore = 4;
      else if (minutes < 10080) freshScore = 2;
    }

    // 5. Seller type (5 pts)
    let sellerScore = 0;
    if (l.sellerType === 'private') {
      sellerScore = 5;
      pros.push('Vendeur particulier');
    } else if (l.sellerType === 'professional') {
      sellerScore = 3;
    }

    // 6. Completeness (10 pts)
    const fields = [
      l.description, (l.images?.length ?? 0) >= 3 ? true : null, l.hp,
      l.firstOwner, l.serviceHistory, l.critairClass,
      l.fuel, l.transmission, l.vehicleType, l.color,
    ];
    const completeScore = fields.filter((v) => v !== null && v !== undefined && v !== '').length;

    if (l.firstOwner) pros.push('Premier propriétaire');
    if (l.serviceHistory) pros.push('Carnet d\'entretien complet');

    const total = priceScore + kmScore + equipScore + freshScore + sellerScore + completeScore;
    const dealCategory: ScoringResult['dealCategory'] =
      total >= 80 ? 'excellent' : total >= 65 ? 'good' : total >= 45 ? 'fair' : 'overpriced';

    return {
      dealScore: total,
      dealCategory,
      marketPriceEstimate: marketMedian,
      pros: dedupe(pros),
      cons: dedupe(cons),
    };
  }

  private async computeMedian(brand: string, model: string, year: number): Promise<number | null> {
    const rows = await this.listings
      .createQueryBuilder('l')
      .select('l.price', 'price')
      .where('l.is_active = true')
      .andWhere('LOWER(l.brand) = LOWER(:brand)', { brand })
      .andWhere('LOWER(l.model) = LOWER(:model)', { model })
      .andWhere('l.year BETWEEN :yMin AND :yMax', { yMin: year - 1, yMax: year + 1 })
      .andWhere('l.price IS NOT NULL')
      .getRawMany<{ price: number }>();

    if (rows.length < 5) return null;
    const sorted = rows.map((r) => Number(r.price)).sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
      ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
      : sorted[mid];
  }

  private equipmentLabels(codes: string[]): string[] {
    const map: Record<string, string> = {
      gps: 'GPS',
      rear_camera: 'caméra',
      cruise_control: 'régulateur',
      heated_seats: 'sièges chauffants',
      panoramic_roof: 'toit pano',
      apple_carplay: 'CarPlay',
      android_auto: 'Android Auto',
      parking_sensors: 'radars',
      bluetooth: 'Bluetooth',
      alloy_wheels: 'jantes alu',
      leather_seats: 'cuir',
      air_conditioning: 'clim',
    };
    return codes.map((c) => map[c] ?? c);
  }
}

function dedupe(xs: string[]): string[] {
  return Array.from(new Set(xs));
}
