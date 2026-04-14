import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Search } from './search.entity';
import { UpsertSearchDto } from './search.dto';

@Injectable()
export class SearchesService {
  constructor(@InjectRepository(Search) private readonly repo: Repository<Search>) {}

  list(userId: string): Promise<Search[]> {
    return this.repo.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  async get(userId: string, id: string): Promise<Search> {
    const s = await this.repo.findOne({ where: { id, userId } });
    if (!s) throw new NotFoundException();
    return s;
  }

  create(userId: string, dto: UpsertSearchDto): Promise<Search> {
    const entity = this.repo.create({ ...dto, userId });
    return this.repo.save(entity);
  }

  async update(userId: string, id: string, dto: UpsertSearchDto): Promise<Search> {
    const existing = await this.get(userId, id);
    Object.assign(existing, dto);
    return this.repo.save(existing);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.get(userId, id);
    await this.repo.delete({ id, userId });
  }

  async duplicate(userId: string, id: string): Promise<Search> {
    const src = await this.get(userId, id);
    const { id: _, createdAt: __, ...rest } = src;
    const copy = this.repo.create({ ...rest, name: `${src.name} (copie)` });
    return this.repo.save(copy);
  }

  async toggleAlert(userId: string, id: string): Promise<Search> {
    const s = await this.get(userId, id);
    s.alertActive = !s.alertActive;
    return this.repo.save(s);
  }

  findActiveAlerts(): Promise<Search[]> {
    return this.repo.find({ where: { alertActive: true } });
  }
}
