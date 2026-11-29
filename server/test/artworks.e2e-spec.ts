import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Artworks API (e2e, PostgreSQL)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    // The schema comes from migrations, exactly as in production.
    await app.get(DataSource).runMigrations();
  });

  afterAll(async () => {
    await app?.close();
  });

  const grid = (size: number, fill: number) => ({
    width: size,
    height: size,
    palette: ['#000000', '#ff004d', '#29adff'],
    pixels: Buffer.alloc(size * size, fill).toString('base64url'),
  });

  it('saves an artwork and loads it back by id', async () => {
    const body = { ...grid(32, 2), palette: ['#000000', '#FF004D', '#29adff'] };

    const created = await request(app.getHttpServer()).post('/artworks').send(body).expect(201);
    expect(created.body.id).toMatch(/^[0-9a-f-]{36}$/);

    const loaded = await request(app.getHttpServer()).get(`/artworks/${created.body.id}`).expect(200);
    expect(loaded.body).toMatchObject({
      id: created.body.id,
      width: 32,
      height: 32,
      palette: ['#000000', '#ff004d', '#29adff'],
      pixels: body.pixels,
    });
    expect(new Date(loaded.body.createdAt).toString()).not.toBe('Invalid Date');
  });

  it('rejects a grid size outside 16, 32 and 64', async () => {
    await request(app.getHttpServer()).post('/artworks').send(grid(20, 0)).expect(400);
  });

  it('rejects pixel data with the wrong length', async () => {
    const body = { ...grid(16, 0), pixels: Buffer.alloc(10, 0).toString('base64url') };
    await request(app.getHttpServer()).post('/artworks').send(body).expect(400);
  });

  it('returns 404 for an unknown artwork', async () => {
    await request(app.getHttpServer()).get('/artworks/00000000-0000-4000-8000-000000000000').expect(404);
  });

  it('returns 400 for an id that is not a UUID', async () => {
    await request(app.getHttpServer()).get('/artworks/not-a-uuid').expect(400);
  });
});
