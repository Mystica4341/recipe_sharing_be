import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AddRecipeStepDto {
  @ApiPropertyOptional({
    example: 4,
    description: 'Thứ tự bước (nếu bỏ trống hệ thống tự đánh số tiếp theo)',
  })
  stepNumber?: number;

  @ApiPropertyOptional({
    example: '3.1',
    description: 'Nhãn hiển thị tùy chọn cho bước nhỏ (VD: 3.1, 3.2, 3.a, 3.b)',
    nullable: true,
  })
  stepLabel?: string | null;

  @ApiProperty({
    example: 'Nêm nếm lại nước dùng và rắc thêm hành ngò trước khi tắt bếp',
    description: 'Nội dung hướng dẫn của bước nấu',
  })
  instruction!: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/step4.jpg',
    description: 'URL ảnh minh họa bước (Cloudinary)',
    nullable: true,
  })
  imageUrl?: string | null;
}
