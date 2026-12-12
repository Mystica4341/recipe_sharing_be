import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBookmarkDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Mã ID của người dùng lưu công thức',
  })
  userId!: string;

  @ApiProperty({
    example: '987e6543-e21b-12d3-a456-426614174999',
    description: 'Mã ID của công thức cần lưu vào sổ tay',
  })
  recipeId!: string;

  @ApiPropertyOptional({
    example: 'Giảm bớt muối và thêm hành phi khi nấu cho gia đình',
    description: 'Ghi chú nấu ăn cá nhân (tối đa 500 ký tự)',
    nullable: true,
  })
  note?: string | null;
}
