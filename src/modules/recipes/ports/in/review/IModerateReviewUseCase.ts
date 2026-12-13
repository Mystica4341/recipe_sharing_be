import { Review } from '../../../domain/entities/review/Review.js';

export const MODERATE_REVIEW_USE_CASE = Symbol('MODERATE_REVIEW_USE_CASE');

export interface IModerateReviewUseCase {
  hide(id: string): Promise<Review>;
  show(id: string): Promise<Review>;
  softDelete(id: string, userId: string, isAdmin?: boolean): Promise<Review>;
  restore(id: string): Promise<Review>;
}
