import { NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { Artwork } from './artwork.entity';
import { ArtworksService } from './artworks.service';
import { CreateArtworkDto } from './dto/create-artwork.dto';

function fakeRepository() {
  return {
    create: jest.fn((data: Partial<Artwork>) => ({ ...data }) as Artwork),
    save: jest.fn(async (entity: Artwork) => ({ ...entity, id: 'generated-id', createdAt: new Date(0) })),
    findOneBy: jest.fn(),
  };
}

describe('ArtworksService', () => {
  const input: CreateArtworkDto = {
    width: 16,
    height: 16,
    palette: ['#FF004D'],
    pixels: Buffer.alloc(256, 1).toString('base64url'),
  };

  it('saves the grid with lowercase palette colors and returns the id', async () => {
    const repo = fakeRepository();
    const service = new ArtworksService(repo as unknown as Repository<Artwork>);

    await expect(service.create(input)).resolves.toEqual({ id: 'generated-id' });
    expect(repo.create).toHaveBeenCalledWith(expect.objectContaining({ palette: ['#ff004d'], width: 16 }));
  });

  it('returns a stored artwork as a DTO', async () => {
    const repo = fakeRepository();
    repo.findOneBy.mockResolvedValue({
      id: 'abc',
      width: 32,
      height: 32,
      palette: ['#000000'],
      pixels: 'AA',
      createdAt: new Date('2024-01-01T00:00:00Z'),
    });
    const service = new ArtworksService(repo as unknown as Repository<Artwork>);

    await expect(service.findOne('abc')).resolves.toEqual({
      id: 'abc',
      width: 32,
      height: 32,
      palette: ['#000000'],
      pixels: 'AA',
      createdAt: '2024-01-01T00:00:00.000Z',
    });
  });

  it('throws NotFound for an unknown id', async () => {
    const repo = fakeRepository();
    repo.findOneBy.mockResolvedValue(null);
    const service = new ArtworksService(repo as unknown as Repository<Artwork>);

    await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});
