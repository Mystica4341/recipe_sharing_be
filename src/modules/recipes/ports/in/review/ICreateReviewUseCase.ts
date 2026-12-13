import { Review } from '../../../domain/entities/review/Review.js';

export interface CreateReviewCommand {
  userId: string;
  recipeId: string;
  rating: number;
  comment?: string | null;
}

export const CREATE_REVIEW_USE_CASE = Symbol('CREATE_REVIEW_USE_CASE');

export interface ICreateReviewUseCase {
  create(command: CreateReviewCommand): Promise<Review>;
}
