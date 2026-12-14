import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Category } from '../../../../../domain/entities/category/Category.js';

export class CategoryResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174555' })
  id: string;

  @ApiProperty({ example: 'Soup' })
  name: string;

  @ApiProperty({ example: 'soup' })
  slug: string;

  @ApiPropertyOptional({
    example: 'Warm broths, noodle soups, and stews',
    nullable: true,
  })
  description: string | null;

  @ApiProperty({ example: '2026-12-14T09:00:00.000Z' })
  createdAt: string;

  constructor(category: Category) {
    this.id = category.id;
    this.name = category.name;
    this.slug = category.slug;
    this.description = category.description;
    this.createdAt = category.createdAt.toISOString();
  }

  static fromDomain(category: Category): CategoryResponseDto {
    return new CategoryResponseDto(category);
  }
}
