import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Bookmark } from '../../../../../domain/entities/bookmark/Bookmark.js';

export class BookmarkResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174111' })
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  userId: string;

  @ApiProperty({ example: '987e6543-e21b-12d3-a456-426614174999' })
  recipeId: string;

  @ApiPropertyOptional({
    example: 'Giảm bớt muối và thêm hành phi',
    nullable: true,
  })
  note: string | null;

  @ApiProperty({ example: '2026-12-12T10:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-12-12T10:00:00.000Z' })
  updatedAt: string;

  constructor(bookmark: Bookmark) {
    this.id = bookmark.id;
    this.userId = bookmark.userId;
    this.recipeId = bookmark.recipeId;
    this.note = bookmark.note;
    this.createdAt = bookmark.createdAt.toISOString();
    this.updatedAt = bookmark.updatedAt.toISOString();
  }

  static fromDomain(bookmark: Bookmark): BookmarkResponseDto {
    return new BookmarkResponseDto(bookmark);
  }
}
