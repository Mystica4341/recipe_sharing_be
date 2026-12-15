import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Review } from '../../../../../domain/entities/review/Review.js';
import { ReviewStatus } from '../../../../../domain/enums/review/ReviewStatus.js';

export class ReviewResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174222' })
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  userId: string;

  @ApiPropertyOptional({ example: 'Minh Foodie', description: 'Tên hiển thị người đánh giá' })
  authorName?: string;

  @ApiProperty({ example: '987e6543-e21b-12d3-a456-426614174999' })
  recipeId: string;

  @ApiProperty({ example: 5 })
  rating: number;

  @ApiPropertyOptional({
    example: 'Công thức chuẩn vị Hà Nội!',
    nullable: true,
  })
  comment: string | null;

  @ApiProperty({ enum: ReviewStatus, example: ReviewStatus.VISIBLE })
  status: ReviewStatus;

  @ApiPropertyOptional({ example: null, nullable: true })
  deletedAt: string | null;

  @ApiProperty({ example: '2026-12-13T10:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-12-13T10:00:00.000Z' })
  updatedAt: string;

  constructor(review: Review, authorName?: string) {
    this.id = review.id;
    this.userId = review.userId;
    this.authorName = authorName;
    this.recipeId = review.recipeId;
    this.rating = review.rating;
    this.comment = review.comment;
    this.status = review.status;
    this.deletedAt = review.deletedAt ? review.deletedAt.toISOString() : null;
    this.createdAt = review.createdAt.toISOString();
    this.updatedAt = review.updatedAt.toISOString();
  }

  static fromDomain(review: Review, authorName?: string): ReviewResponseDto {
    return new ReviewResponseDto(review, authorName);
  }
}
