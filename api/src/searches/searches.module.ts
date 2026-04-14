import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Search } from './search.entity';
import { SearchesService } from './searches.service';
import { SearchesController } from './searches.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([Search]), AuthModule],
  controllers: [SearchesController],
  providers: [SearchesService],
  exports: [SearchesService, TypeOrmModule],
})
export class SearchesModule {}
