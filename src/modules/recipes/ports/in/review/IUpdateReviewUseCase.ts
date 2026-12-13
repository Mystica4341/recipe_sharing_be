import { Review } from '../../../domain/entities/review/Review.js';

export interface UpdateReviewCommand {
  rating?: number;
  comment?: string | null;
}

export const UPDATE_REVIEW_USE_CASE = Symbol('UPDATE_REVIEW_USE_CASE');

export interface IUpdateReviewUseCase {
  update(id: string, userId: string, command: UpdateReviewCommand): Promise<Review>;
}
