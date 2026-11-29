import { Controller, Get, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ArtworksModule } from './artworks/artworks.module';
import { dataSourceOptions } from './database/data-source';

@ApiTags('health')
@Controller('health')
class HealthController {
  @Get()
  @ApiOkResponse({ description: 'The API is up.' })
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}

@Module({
  imports: [TypeOrmModule.forRoot({ ...dataSourceOptions, migrationsRun: true }), ArtworksModule],
  controllers: [HealthController],
})
export class AppModule {}
