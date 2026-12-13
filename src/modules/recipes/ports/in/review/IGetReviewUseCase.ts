import { Review } from '../../../domain/entities/review/Review.js';
import { ReviewRatingSummary } from '../../out/review/IReviewRepository.js';

export const GET_REVIEW_USE_CASE = Symbol('GET_REVIEW_USE_CASE');

export interface IGetReviewUseCase {
  getById(id: string, includeDeleted?: boolean): Promise<Review>;
  getByRecipeId(recipeId: string, includeHidden?: boolean): Promise<Review[]>;
  getByUserId(userId: string, includeDeleted?: boolean): Promise<Review[]>;
  getRatingSummary(recipeId: string): Promise<ReviewRatingSummary>;
}
