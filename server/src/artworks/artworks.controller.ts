import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ArtworksService } from './artworks.service';
import { ArtworkDto, CreatedArtworkDto } from './dto/artwork.dto';
import { CreateArtworkDto } from './dto/create-artwork.dto';

@ApiTags('artworks')
@Controller('artworks')
export class ArtworksController {
  constructor(private readonly artworks: ArtworksService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ type: CreatedArtworkDto, description: 'Artwork saved; returns its id.' })
  @ApiBadRequestResponse({ description: 'Invalid grid size, palette or pixel data.' })
  create(@Body() body: CreateArtworkDto): Promise<CreatedArtworkDto> {
    return this.artworks.create(body);
  }

  @Get(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: ArtworkDto })
  @ApiBadRequestResponse({ description: 'The id is not a UUID.' })
  @ApiNotFoundResponse({ description: 'No artwork has this id.' })
  findOne(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string): Promise<ArtworkDto> {
    return this.artworks.findOne(id);
  }
}
