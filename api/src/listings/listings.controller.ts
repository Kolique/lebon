import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { ListingsService } from './listings.service';

@Controller()
export class ListingsController {
  constructor(private readonly service: ListingsService) {}

  @Get('listings')
  async list(@Query() query: Record<string, string>) {
    return this.service.query(null, {
      brand: query.brand,
      model: query.model,
      yearMin: query.yearMin ? Number(query.yearMin) : undefined,
      yearMax: query.yearMax ? Number(query.yearMax) : undefined,
      kmMax: query.kmMax ? Number(query.kmMax) : undefined,
      priceMin: query.priceMin ? Number(query.priceMin) : undefined,
      priceMax: query.priceMax ? Number(query.priceMax) : undefined,
      fuel: query.fuel,
      transmission: query.transmission,
      vehicleType: query.vehicleType,
      city: query.city,
      dealCategory: query.dealCategory,
      source: query.source,
      limit: query.limit ? Number(query.limit) : undefined,
      cursor: query.cursor,
      sort: (query.sort as 'score' | 'recent' | 'price_asc' | 'price_desc') ?? 'score',
    });
  }

  @Get('listings/:id')
  get(@Param('id') id: string) {
    return this.service.findById(id);
  }

  @Post('listings/:id/seen')
  @UseGuards(JwtAuthGuard)
  seen(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.service.markSeen(user.id, id).then(() => ({ ok: true }));
  }

  @Post('listings/:id/hide')
  @UseGuards(JwtAuthGuard)
  hide(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.service.hide(user.id, id).then(() => ({ ok: true }));
  }

  @Post('compare')
  compare(@Body() body: { listingIds: string[] }) {
    return this.service.compare(body.listingIds ?? []);
  }
}
