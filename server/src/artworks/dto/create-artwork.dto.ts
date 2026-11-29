import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsString, Matches } from 'class-validator';
import { GRID_SIZES, MAX_PALETTE_COLORS, type GridSize } from '../pixel-data';
import { IsPixelDataForGrid } from './pixel-data.validator';

export class CreateArtworkDto {
  @ApiProperty({ enum: GRID_SIZES, example: 32 })
  @IsInt()
  @IsIn(GRID_SIZES)
  width!: GridSize;

  @ApiProperty({ enum: GRID_SIZES, example: 32 })
  @IsInt()
  @IsIn(GRID_SIZES)
  height!: GridSize;

  @ApiProperty({
    type: [String],
    example: ['#000000', '#ff004d'],
    description: `Colors as #rrggbb. Index n in the pixels maps to palette[n - 1]. At most ${MAX_PALETTE_COLORS}.`,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_PALETTE_COLORS)
  @Matches(/^#[0-9a-fA-F]{6}$/, { each: true, message: 'each palette entry must be #rrggbb' })
  palette!: string[];

  @ApiProperty({
    description:
      'Base64url of one byte per cell, row-major. 0 = transparent, n = palette[n - 1]. ' +
      'Length must match width x height.',
    example:
      'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  })
  @IsString()
  @IsPixelDataForGrid()
  pixels!: string;
}
