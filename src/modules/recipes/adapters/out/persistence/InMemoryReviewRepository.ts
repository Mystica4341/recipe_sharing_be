import { Injectable } from '@nestjs/common';
import {
  IReviewRepository,
  ReviewRatingSummary,
} from '../../../ports/out/review/IReviewRepository.js';
import { Review } from '../../../domain/entities/review/Review.js';

@Injectable()
export class InMemoryReviewRepository implements IReviewRepository {
  private readonly reviews: Map<string, Review> = new Map();

  async save(review: Review): Promise<Review> {
    this.reviews.set(review.id, review);
    return review;
  }

  async findById(id: string, includeDeleted = false): Promise<Review | null> {
    const review = this.reviews.get(id);
    if (!review) {
      return null;
    }
    if (!includeDeleted && review.isDeleted()) {
      return null;
    }
    return review;
  }

  async findByUserAndRecipe(
    userId: string,
    recipeId: string,
    includeDeleted = false,
  ): Promise<Review | null> {
    const normalizedUserId = userId.trim();
    const normalizedRecipeId = recipeId.trim();

    for (const review of this.reviews.values()) {
      if (
        review.userId === normalizedUserId &&
        review.recipeId === normalizedRecipeId &&
        (includeDeleted || !review.isDeleted())
      ) {
        return review;
      }
    }
    return null;
  }

  async findByRecipeId(recipeId: string, includeHidden = false): Promise<Review[]> {
    const normalizedRecipeId = recipeId.trim();
    return Array.from(this.reviews.values())
      .filter((review) => {
        if (review.recipeId !== normalizedRecipeId || review.isDeleted()) {
          return false;
        }
        return includeHidden ? true : review.isVisible();
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async findByUserId(userId: string, includeDeleted = false): Promise<Review[]> {
    const normalizedUserId = userId.trim();
    return Array.from(this.reviews.values())
      .filter(
        (review) =>
          review.userId === normalizedUserId && (includeDeleted || !review.isDeleted()),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getRatingSummaryByRecipeId(recipeId: string): Promise<ReviewRatingSummary> {
    const visibleReviews = await this.findByRecipeId(recipeId, false);
    const totalReviews = visibleReviews.length;
    if (totalReviews === 0) {
      return { averageRating: 0, totalReviews: 0 };
    }

    const sum = visibleReviews.reduce((acc, item) => acc + item.rating, 0);
    const averageRating = Math.round((sum / totalReviews) * 100) / 100;
    return { averageRating, totalReviews };
  }

  async softDelete(id: string): Promise<boolean> {
    const review = this.reviews.get(id);
    if (!review || review.isDeleted()) {
      return false;
    }
    review.softDelete();
    this.reviews.set(review.id, review);
    return true;
  }

  async delete(id: string): Promise<boolean> {
    return this.reviews.delete(id);
  }
}
