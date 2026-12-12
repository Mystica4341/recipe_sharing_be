import { ApiProperty } from '@nestjs/swagger';

export class BookmarkCountResponseDto {
  @ApiProperty({ example: '987e6543-e21b-12d3-a456-426614174999' })
  recipeId!: string;

  @ApiProperty({ example: 42 })
  count!: number;
}
