import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTagDto {
  @ApiProperty({ example: 'Món Tết', description: 'Tên thẻ (tag)' })
  name!: string;

  @ApiPropertyOptional({
    example: 'mon-tet',
    description: 'Slug đường dẫn (tự động tạo từ tên nếu bỏ trống)',
  })
  slug?: string;
}
