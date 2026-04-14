import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ScoringService } from './scoring.service';
import { Listing } from '../listings/listing.entity';

describe('ScoringService', () => {
  let service: ScoringService;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      providers: [
        ScoringService,
        {
          provide: getRepositoryToken(Listing),
          useValue: {
            createQueryBuilder: () => ({
              select: () => ({
                where: () => ({
                  andWhere: () => ({
                    andWhere: () => ({
                      andWhere: () => ({
                        andWhere: () => ({ getRawMany: async () => [] }),
                      }),
                    }),
                  }),
                }),
              }),
            }),
          },
        },
      ],
    }).compile();
    service = mod.get(ScoringService);
  });

  function buildListing(overrides: Partial<Listing>): Listing {
    return {
      id: 'x', sourceSite: 'seed', externalId: 'x', listingUrl: '', title: 'x',
      description: 'desc', brand: 'Renault', model: 'Clio', version: null,
      year: 2020, km: 50000, price: 10000,
      fuel: 'petrol', transmission: 'manual', hp: 90, vehicleType: 'hatchback',
      doors: 5, seats: 5, color: 'rouge',
      city: 'Paris', postalCode: '75001', latitude: null, longitude: null,
      sellerType: 'private', firstOwner: true, serviceHistory: true, critairClass: '1',
      equipment: ['gps', 'rear_camera', 'apple_carplay', 'bluetooth'],
      images: ['a', 'b', 'c'],
      postedAt: new Date(), scrapedAt: new Date(), updatedAt: new Date(), isActive: true,
      dealScore: null, dealCategory: null, marketPriceEstimate: null, pros: null, cons: null,
      fingerprint: null, ...overrides,
    } as Listing;
  }

  it('scores a clean recent listing favourably', async () => {
    const r = await service.score(buildListing({}));
    expect(r.dealScore).toBeGreaterThan(0);
    expect(['excellent', 'good', 'fair', 'overpriced']).toContain(r.dealCategory);
  });

  it('penalises high mileage', async () => {
    const r = await service.score(buildListing({ year: 2020, km: 300000 }));
    expect(r.cons.join(' ')).toMatch(/[Kk]ilométrage/);
  });

  it('rewards recent postings', async () => {
    const r = await service.score(buildListing({ postedAt: new Date() }));
    expect(r.pros.join(' ')).toMatch(/fraîche/);
  });
});
