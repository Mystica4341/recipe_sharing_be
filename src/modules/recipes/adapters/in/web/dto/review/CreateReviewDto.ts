import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReviewDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  userId!: string;

  @ApiProperty({ example: '987e6543-e21b-12d3-a456-426614174999' })
  recipeId!: string;

  @ApiProperty({
    example: 5,
    minimum: 1,
    maximum: 5,
    description: 'Điểm đánh giá từ 1 đến 5 sao',
  })
  rating!: number;

  @ApiPropertyOptional({
    example: 'Nước dùng rất thơm và vừa miệng, cả nhà đều khen!',
    description: 'Bình luận hoặc mẹo nấu ăn (tối đa 2000 ký tự)',
    nullable: true,
  })
  comment?: string | null;
}
