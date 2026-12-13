import { ApiProperty } from '@nestjs/swagger';

export class ReviewRatingSummaryResponseDto {
  @ApiProperty({ example: '987e6543-e21b-12d3-a456-426614174999' })
  recipeId!: string;

  @ApiProperty({ example: 4.75, description: 'Điểm đánh giá trung bình (1-5)' })
  averageRating!: number;

  @ApiProperty({ example: 16, description: 'Tổng số lượt đánh giá hiển thị' })
  totalReviews!: number;
}
