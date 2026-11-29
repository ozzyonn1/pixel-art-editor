import { ApiProperty } from '@nestjs/swagger';
import { GRID_SIZES, type GridSize } from '../pixel-data';
import type { Artwork } from '../artwork.entity';

export class CreatedArtworkDto {
  @ApiProperty({ format: 'uuid', example: '3f1c2a7e-8b1d-4c3a-9e2f-5a6b7c8d9e0f' })
  id!: string;
}

export class ArtworkDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: GRID_SIZES })
  width!: GridSize;

  @ApiProperty({ enum: GRID_SIZES })
  height!: GridSize;

  @ApiProperty({ type: [String] })
  palette!: string[];

  @ApiProperty()
  pixels!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  static from(artwork: Artwork): ArtworkDto {
    return {
      id: artwork.id,
      width: artwork.width as GridSize,
      height: artwork.height as GridSize,
      palette: artwork.palette,
      pixels: artwork.pixels,
      createdAt: artwork.createdAt.toISOString(),
    };
  }
}
