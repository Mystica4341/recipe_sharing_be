import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateReviewDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'ID chủ sở hữu đánh giá',
  })
  userId!: string;

  @ApiPropertyOptional({
    example: 4,
    minimum: 1,
    maximum: 5,
    description: 'Điểm sao mới (1-5)',
  })
  rating?: number;

  @ApiPropertyOptional({
    example: 'Nêm thêm chút nước mắm sẽ đậm vị hơn',
    description: 'Bình luận mới (truyền null để xóa bình luận)',
    nullable: true,
  })
  comment?: string | null;
}
