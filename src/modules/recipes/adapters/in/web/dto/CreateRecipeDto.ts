import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RecipeDifficulty } from '../../../../domain/enums/recipe/RecipeDifficulty.js';

export class CreateRecipeIngredientDto {
  @ApiProperty({ example: 'Thịt bò tái', description: 'Tên nguyên liệu' })
  name!: string;

  @ApiProperty({
    example: '1/4',
    description: 'Định lượng nguyên liệu (số hoặc phân số bếp như 1/4, 2/3, 1 1/2)',
    oneOf: [{ type: 'number' }, { type: 'string' }],
  })
  amount!: number | string;

  @ApiProperty({ example: 'g', description: 'Đơn vị đo lường' })
  unit!: string;
}

export class CreateRecipeStepDto {
  @ApiProperty({ example: 1, description: 'Thứ tự bước thực hiện' })
  stepNumber!: number;

  @ApiProperty({
    example: 'Nấu nước dùng từ xương ống trong 4-6 tiếng',
    description: 'Nội dung hướng dẫn của bước',
  })
  instruction!: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/step1.jpg',
    description: 'URL ảnh minh họa bước (Cloudinary)',
    nullable: true,
  })
  imageUrl?: string | null;
}

export class CreateRecipeDto {
  @ApiProperty({
    example: 'Phở Bò Hà Nội',
    description: 'Tên món ăn',
  })
  title!: string;

  @ApiPropertyOptional({
    example: 'pho-bo-ha-noi',
    description: 'Đường dẫn thân thiện (tự động tạo từ tên món nếu bỏ trống)',
  })
  slug?: string;

  @ApiProperty({
    example: 'Món phở truyền thống đậm đà hương vị Việt',
    description: 'Mô tả ngắn gọn về món ăn',
  })
  description!: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/pho.jpg',
    description: 'URL ảnh bìa món ăn (Cloudinary)',
    nullable: true,
  })
  thumbnailUrl?: string | null;

  @ApiPropertyOptional({
    example: 'https://www.youtube.com/watch?v=example',
    description: 'URL video hướng dẫn (nếu có)',
    nullable: true,
  })
  videoUrl?: string | null;

  @ApiProperty({
    example: 45,
    description: 'Thời gian nấu (phút)',
  })
  cookingTimeMinutes!: number;

  @ApiPropertyOptional({
    enum: RecipeDifficulty,
    example: RecipeDifficulty.MEDIUM,
    description: 'Độ khó món ăn',
  })
  difficulty?: RecipeDifficulty;

  @ApiProperty({
    example: 4,
    description: 'Khẩu phần ăn (số người)',
  })
  servings!: number;

  @ApiPropertyOptional({
    example: 'Northern Vietnam',
    description: 'Vùng miền / Xuất xứ món ăn',
    nullable: true,
  })
  region?: string | null;

  @ApiPropertyOptional({
    example: ['Soup', 'Traditional'],
    description: 'Danh sách danh mục món ăn',
    type: [String],
  })
  categories?: string[];

  @ApiPropertyOptional({
    example: ['Beef', 'Breakfast'],
    description: 'Danh sách thẻ (tags)',
    type: [String],
  })
  tags?: string[];

  @ApiPropertyOptional({
    type: [CreateRecipeIngredientDto],
    description:
      'Danh sách nguyên liệu có cấu trúc (tùy chọn — có thể thêm riêng qua /recipes/:recipeId/ingredients)',
  })
  ingredients?: CreateRecipeIngredientDto[];

  @ApiPropertyOptional({
    type: [CreateRecipeStepDto],
    description:
      'Danh sách các bước hướng dẫn nấu chi tiết (tùy chọn — có thể thêm riêng qua /recipes/:recipeId/steps)',
  })
  steps?: CreateRecipeStepDto[];

  @ApiProperty({
    example: 'admin-user-id',
    description: 'Mã ID của tác giả (Admin)',
  })
  authorId!: string;
}
