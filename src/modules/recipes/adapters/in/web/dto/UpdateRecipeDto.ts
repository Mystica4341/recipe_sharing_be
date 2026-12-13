import { ApiPropertyOptional } from '@nestjs/swagger';
import { RecipeDifficulty } from '../../../../domain/enums/recipe/RecipeDifficulty.js';
import {
  CreateRecipeIngredientDto,
  CreateRecipeStepDto,
} from './CreateRecipeDto.js';

export class UpdateRecipeDto {
  @ApiPropertyOptional({ example: 'Phở Bò Gia Truyền', description: 'Tên món ăn mới' })
  title?: string;

  @ApiPropertyOptional({ example: 'pho-bo-gia-truyen', description: 'Slug mới' })
  slug?: string;

  @ApiPropertyOptional({ example: 'Nước dùng ninh xương 6 tiếng đậm đà' })
  description?: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/pho-v2.jpg',
    nullable: true,
  })
  thumbnailUrl?: string | null;

  @ApiPropertyOptional({
    example: 'https://www.youtube.com/watch?v=example',
    nullable: true,
  })
  videoUrl?: string | null;

  @ApiPropertyOptional({ example: 90, description: 'Thời gian nấu (phút)' })
  cookingTimeMinutes?: number;

  @ApiPropertyOptional({ enum: RecipeDifficulty, example: RecipeDifficulty.HARD })
  difficulty?: RecipeDifficulty;

  @ApiPropertyOptional({ example: 6, description: 'Khẩu phần ăn (số người)' })
  servings?: number;

  @ApiPropertyOptional({ example: 'Northern Vietnam', nullable: true })
  region?: string | null;

  @ApiPropertyOptional({ example: ['Soup', 'Traditional'], type: [String] })
  categories?: string[];

  @ApiPropertyOptional({ example: ['Beef', 'Weekend'], type: [String] })
  tags?: string[];

  @ApiPropertyOptional({ type: [CreateRecipeIngredientDto] })
  ingredients?: CreateRecipeIngredientDto[];

  @ApiPropertyOptional({ type: [CreateRecipeStepDto] })
  steps?: CreateRecipeStepDto[];
}
