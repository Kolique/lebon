import { Controller, Delete, Get, Injectable, Module, Param, Post, UseGuards } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from './favorite.entity';
import { Listing } from '../listings/listing.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { AuthModule } from '../auth/auth.module';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite) private readonly favs: Repository<Favorite>,
    @InjectRepository(Listing) private readonly listings: Repository<Listing>,
  ) {}

  async list(userId: string): Promise<Listing[]> {
    const favs = await this.favs.find({ where: { userId }, order: { createdAt: 'DESC' } });
    if (!favs.length) return [];
    return this.listings
      .createQueryBuilder('l')
      .where('l.id IN (:...ids)', { ids: favs.map((f) => f.listingId) })
      .getMany();
  }

  async add(userId: string, listingId: string): Promise<{ ok: true }> {
    await this.favs.createQueryBuilder().insert().values({ userId, listingId }).orIgnore().execute();
    return { ok: true };
  }

  async remove(userId: string, listingId: string): Promise<{ ok: true }> {
    await this.favs.delete({ userId, listingId });
    return { ok: true };
  }
}

@Controller('favorites')
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly svc: FavoritesService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.svc.list(user.id);
  }

  @Post(':listingId')
  add(@CurrentUser() user: AuthenticatedUser, @Param('listingId') lid: string) {
    return this.svc.add(user.id, lid);
  }

  @Delete(':listingId')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('listingId') lid: string) {
    return this.svc.remove(user.id, lid);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Favorite, Listing]), AuthModule],
  controllers: [FavoritesController],
  providers: [FavoritesService],
})
export class FavoritesModule {}
