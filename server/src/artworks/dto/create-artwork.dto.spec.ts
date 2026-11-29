import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateArtworkDto } from './create-artwork.dto';

const cells = (width: number, height: number, fill = 0) =>
  Buffer.alloc(width * height, fill).toString('base64url');

function build(overrides: Record<string, unknown> = {}) {
  return plainToInstance(CreateArtworkDto, {
    width: 16,
    height: 16,
    palette: ['#000000', '#ff004d'],
    pixels: cells(16, 16, 1),
    ...overrides,
  });
}

async function messages(dto: CreateArtworkDto): Promise<string[]> {
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  return errors.flatMap((e) => Object.values(e.constraints ?? {}));
}

describe('CreateArtworkDto', () => {
  it.each([16, 32, 64])('accepts a %i grid', async (size) => {
    expect(await messages(build({ width: size, height: size, pixels: cells(size, size) }))).toEqual([]);
  });

  it.each([0, 8, 20, 128, 16.5, '16'])('rejects grid size %p', async (size) => {
    expect((await messages(build({ width: size }))).length).toBeGreaterThan(0);
  });

  it('rejects pixel data whose length does not match the grid', async () => {
    const msgs = await messages(build({ pixels: cells(16, 15) }));
    expect(msgs.join(' ')).toMatch(/decode to 256 bytes/);
  });

  it('rejects palette entries that are not #rrggbb', async () => {
    expect((await messages(build({ palette: ['red'] }))).join(' ')).toMatch(/#rrggbb/);
  });

  it('rejects an empty palette', async () => {
    expect((await messages(build({ palette: [] }))).length).toBeGreaterThan(0);
  });

  it('rejects palettes above 255 colors', async () => {
    const palette = Array.from({ length: 256 }, (_, i) => `#${i.toString(16).padStart(6, '0')}`);
    expect((await messages(build({ palette }))).length).toBeGreaterThan(0);
  });

  it('rejects unknown fields', async () => {
    expect((await messages(build({ owner: 'x' }))).length).toBeGreaterThan(0);
  });
});
