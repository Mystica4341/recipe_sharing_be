import { ApiProperty } from '@nestjs/swagger';
import { RecipeResponseDto } from './RecipeResponseDto.js';
import { PaginatedRecipesResult } from '../../../../ports/in/recipe/IGetRecipeUseCase.js';

export class PaginatedRecipesResponseDto {
  @ApiProperty({ type: [RecipeResponseDto] })
  items: RecipeResponseDto[];

  @ApiProperty({ example: 24 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 12 })
  limit: number;

  @ApiProperty({ example: 2 })
  totalPages: number;

  constructor(result: PaginatedRecipesResult) {
    this.items = result.items.map((recipe) => RecipeResponseDto.fromDomain(recipe));
    this.total = result.total;
    this.page = result.page;
    this.limit = result.limit;
    this.totalPages = result.totalPages;
  }

  static fromDomain(result: PaginatedRecipesResult): PaginatedRecipesResponseDto {
    return new PaginatedRecipesResponseDto(result);
  }
}
