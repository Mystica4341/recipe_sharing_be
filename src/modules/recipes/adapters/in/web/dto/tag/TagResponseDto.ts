import { ApiProperty } from '@nestjs/swagger';
import { Tag } from '../../../../../domain/entities/tag/Tag.js';

export class TagResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174777' })
  id: string;

  @ApiProperty({ example: 'Traditional' })
  name: string;

  @ApiProperty({ example: 'traditional' })
  slug: string;

  @ApiProperty({ example: '2026-12-14T09:00:00.000Z' })
  createdAt: string;

  constructor(tag: Tag) {
    this.id = tag.id;
    this.name = tag.name;
    this.slug = tag.slug;
    this.createdAt = tag.createdAt.toISOString();
  }

  static fromDomain(tag: Tag): TagResponseDto {
    return new TagResponseDto(tag);
  }
}
