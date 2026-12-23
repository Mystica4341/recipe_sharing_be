import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Recipe } from '../../../../domain/entities/recipe/Recipe.js';
import { RecipeDifficulty } from '../../../../domain/enums/recipe/RecipeDifficulty.js';
import { RecipeStatus } from '../../../../domain/enums/recipe/RecipeStatus.js';

export class RecipeIngredientResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174001' })
  id: string;

  @ApiProperty({ example: 'Thịt bò tái' })
  name: string;

  @ApiProperty({ example: 300 })
  amount: number;

  @ApiProperty({ example: 'g' })
  unit: string;
}

export class RecipeStepResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174002' })
  id: string;

  @ApiProperty({ example: 1 })
  stepNumber: number;

  @ApiPropertyOptional({
    example: '3.1',
    description: 'Nhãn tùy chọn cho bước nhỏ (VD: 3.1, 3.a)',
    nullable: true,
  })
  stepLabel: string | null;

  @ApiProperty({ example: 'Nấu nước dùng từ xương ống trong 4-6 tiếng' })
  instruction: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/step1.jpg',
    nullable: true,
  })
  imageUrl: string | null;
}

export class RecipeAuthorResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174010' })
  id: string;

  @ApiProperty({ example: 'Bếp Trưởng Lan' })
  displayName: string;

  @ApiProperty({ example: 'cheflan' })
  username: string;

  @ApiPropertyOptional({ example: 'https://res.cloudinary.com/...', nullable: true })
  avatarUrl: string | null;

  @ApiProperty({ example: 'CHEF' })
  role: string;
}

export class RecipeResponseDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Mã định danh duy nhất của công thức',
  })
  id: string;

  @ApiProperty({
    example: 'Phở Bò Hà Nội',
    description: 'Tên món ăn',
  })
  title: string;

  @ApiProperty({
    example: 'pho-bo-ha-noi',
    description: 'Slug đường dẫn công thức',
  })
  slug: string;

  @ApiProperty({
    example: 'Món phở truyền thống đậm đà hương vị Việt',
    description: 'Mô tả ngắn gọn về món ăn',
  })
  description: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/pho.jpg',
    nullable: true,
  })
  thumbnailUrl: string | null;

  @ApiPropertyOptional({
    example: 'https://www.youtube.com/watch?v=example',
    nullable: true,
  })
  videoUrl: string | null;

  @ApiProperty({
    example: 45,
    description: 'Thời gian nấu (phút)',
  })
  cookingTimeMinutes: number;

  @ApiProperty({
    enum: RecipeDifficulty,
    example: RecipeDifficulty.MEDIUM,
  })
  difficulty: RecipeDifficulty;

  @ApiProperty({
    example: 4,
    description: 'Khẩu phần ăn (người)',
  })
  servings: number;

  @ApiPropertyOptional({
    example: 'Northern Vietnam',
    nullable: true,
  })
  region: string | null;

  @ApiProperty({ example: ['Soup', 'Traditional'], type: [String] })
  categories: string[];

  @ApiProperty({ example: ['Beef', 'Breakfast'], type: [String] })
  tags: string[];

  @ApiProperty({ type: [RecipeIngredientResponseDto] })
  ingredients: RecipeIngredientResponseDto[];

  @ApiProperty({ type: [RecipeStepResponseDto] })
  steps: RecipeStepResponseDto[];

  @ApiProperty({
    enum: RecipeStatus,
    example: RecipeStatus.DRAFT,
  })
  status: RecipeStatus;

  @ApiProperty({ example: 'admin-user-id' })
  authorId: string;

  @ApiPropertyOptional({ type: RecipeAuthorResponseDto, nullable: true })
  author: RecipeAuthorResponseDto | null;

  @ApiProperty({ example: 0 })
  viewCount: number;

  @ApiProperty({ example: 4.8, description: 'Điểm đánh giá trung bình (0 nếu chưa có đánh giá)' })
  averageRating: number;

  @ApiProperty({ example: 12, description: 'Tổng số lượt đánh giá hiển thị' })
  reviewCount: number;

  @ApiProperty({
    example: '2026-11-13T10:00:00.000Z',
    description: 'Thời điểm tạo',
  })
  createdAt: string;

  @ApiProperty({
    example: '2026-11-13T10:00:00.000Z',
    description: 'Thời điểm cập nhật gần nhất',
  })
  updatedAt: string;

  constructor(recipe: Recipe) {
    this.id = recipe.id;
    this.title = recipe.title;
    this.slug = recipe.slug;
    this.description = recipe.description;
    this.thumbnailUrl = recipe.thumbnailUrl;
    this.videoUrl = recipe.videoUrl;
    this.cookingTimeMinutes = recipe.cookingTimeMinutes;
    this.difficulty = recipe.difficulty;
    this.servings = recipe.servings;
    this.region = recipe.region;
    this.categories = recipe.categories;
    this.tags = recipe.tags;
    this.ingredients = recipe.ingredients.map((item) => ({
      id: item.id,
      name: item.name,
      amount: item.amount,
      unit: item.unit,
    }));
    this.steps = recipe.steps.map((step) => ({
      id: step.id,
      stepNumber: step.stepNumber,
      stepLabel: step.stepLabel,
      instruction: step.instruction,
      imageUrl: step.imageUrl,
    }));
    this.status = recipe.status;
    this.authorId = recipe.authorId;
    this.author = recipe.author
      ? {
          id: recipe.author.id,
          displayName: recipe.author.displayName,
          username: recipe.author.username,
          avatarUrl: recipe.author.avatarUrl,
          role: recipe.author.role,
        }
      : null;
    this.viewCount = recipe.viewCount;
    this.averageRating = recipe.averageRating;
    this.reviewCount = recipe.reviewCount;
    this.createdAt = recipe.createdAt.toISOString();
    this.updatedAt = recipe.updatedAt.toISOString();
  }

  static fromDomain(recipe: Recipe): RecipeResponseDto {
    return new RecipeResponseDto(recipe);
  }
}
