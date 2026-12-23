import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IngredientDictionaryItem } from '../../../../../domain/entities/ingredient/IngredientDictionaryItem.js';

export class IngredientDictionaryResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174050' })
  id: string;

  @ApiProperty({ example: 'Khoai tây' })
  name: string;

  @ApiProperty({ example: 'khoai-tay' })
  slug: string;

  @ApiPropertyOptional({ example: 'Rau củ & Thảo mộc', nullable: true })
  category: string | null;

  @ApiProperty({ example: 'củ' })
  defaultUnit: string;

  @ApiProperty({ example: '2026-12-23T10:00:00.000Z' })
  createdAt: string;

  constructor(item: IngredientDictionaryItem) {
    this.id = item.id;
    this.name = item.name;
    this.slug = item.slug;
    this.category = item.category;
    this.defaultUnit = item.defaultUnit;
    this.createdAt = item.createdAt.toISOString();
  }

  static fromDomain(item: IngredientDictionaryItem): IngredientDictionaryResponseDto {
    return new IngredientDictionaryResponseDto(item);
  }
}
