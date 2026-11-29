import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Artwork } from './artwork.entity';
import { ArtworkDto, CreatedArtworkDto } from './dto/artwork.dto';
import { CreateArtworkDto } from './dto/create-artwork.dto';

@Injectable()
export class ArtworksService {
  constructor(
    @InjectRepository(Artwork)
    private readonly artworks: Repository<Artwork>,
  ) {}

  async create(input: CreateArtworkDto): Promise<CreatedArtworkDto> {
    const saved = await this.artworks.save(
      this.artworks.create({
        width: input.width,
        height: input.height,
        palette: input.palette.map((color) => color.toLowerCase()),
        pixels: input.pixels,
      }),
    );
    return { id: saved.id };
  }

  async findOne(id: string): Promise<ArtworkDto> {
    const artwork = await this.artworks.findOneBy({ id });
    if (!artwork) {
      throw new NotFoundException(`Artwork ${id} not found`);
    }
    return ArtworkDto.from(artwork);
  }
}
