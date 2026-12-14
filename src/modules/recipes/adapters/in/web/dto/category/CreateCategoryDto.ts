import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Món Chay', description: 'Tên danh mục món ăn' })
  name!: string;

  @ApiPropertyOptional({
    example: 'mon-chay',
    description: 'Slug đường dẫn (tự động tạo từ tên nếu bỏ trống)',
  })
  slug?: string;

  @ApiPropertyOptional({
    example: 'Các món ăn chay thanh đạm, tốt cho sức khỏe',
    nullable: true,
  })
  description?: string | null;
}
