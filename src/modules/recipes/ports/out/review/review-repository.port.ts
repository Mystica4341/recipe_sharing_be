import { Review } from '../../../domain/entities/review/review.entity.js';

export const REVIEW_REPOSITORY_PORT = Symbol('REVIEW_REPOSITORY_PORT');

export interface ReviewRatingSummary {
  averageRating: number;
  totalReviews: number;
}

export interface ReviewRepositoryPort {
  save(review: Review): Promise<Review>;
  findById(id: string, includeDeleted?: boolean): Promise<Review | null>;
  findByUserAndRecipe(
    userId: string,
    recipeId: string,
    includeDeleted?: boolean,
  ): Promise<Review | null>;
  findByRecipeId(recipeId: string, includeHidden?: boolean): Promise<Review[]>;
  findByUserId(userId: string, includeDeleted?: boolean): Promise<Review[]>;
  getRatingSummaryByRecipeId(recipeId: string): Promise<ReviewRatingSummary>;
  softDelete(id: string): Promise<boolean>;
  delete(id: string): Promise<boolean>;
}
