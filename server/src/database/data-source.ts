import 'reflect-metadata';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { Artwork } from '../artworks/artwork.entity';

/**
 * Connection settings come from the environment. Defaults match docker-compose.yml
 * so the CLI and the app work out of the box against the compose database.
 */
export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: Number(process.env.DATABASE_PORT ?? 5432),
  username: process.env.DATABASE_USER ?? 'pixelsmith',
  password: process.env.DATABASE_PASSWORD ?? 'pixelsmith',
  database: process.env.DATABASE_NAME ?? 'pixelsmith',
  entities: [Artwork],
  migrations: [__dirname + '/migrations/*.{ts,js}'],
  // Schema changes only go through migrations, never through synchronize.
  synchronize: false,
  migrationsRun: false,
};

export default new DataSource(dataSourceOptions);
