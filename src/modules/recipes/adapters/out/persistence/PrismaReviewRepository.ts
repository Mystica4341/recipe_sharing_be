import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import {
  IReviewRepository,
  ReviewRatingSummary,
} from '../../../ports/out/review/IReviewRepository.js';
import { Review } from '../../../domain/entities/review/Review.js';
import { ReviewStatus } from '../../../domain/enums/review/ReviewStatus.js';
import type { Review as PrismaReview } from '../../../../../generated/prisma/client.js';

@Injectable()
export class PrismaReviewRepository implements IReviewRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(review: Review): Promise<Review> {
    const record = await this.prisma.review.upsert({
      where: { id: review.id },
      create: {
        id: review.id,
        userId: review.userId,
        recipeId: review.recipeId,
        rating: review.rating,
        comment: review.comment,
        status: review.status,
        deletedAt: review.deletedAt,
        createdAt: review.createdAt,
      },
      update: {
        rating: review.rating,
        comment: review.comment,
        status: review.status,
        deletedAt: review.deletedAt,
      },
    });
    return this.toDomain(record);
  }

  async findById(id: string, includeDeleted = false): Promise<Review | null> {
    const record = await this.prisma.review.findUnique({ where: { id } });
    if (!record) return null;
    if (!includeDeleted && (record.status === 'DELETED' || record.deletedAt !== null)) {
      return null;
    }
    return this.toDomain(record);
  }

  async findByUserAndRecipe(
    userId: string,
    recipeId: string,
    includeDeleted = false,
  ): Promise<Review | null> {
    const record = await this.prisma.review.findUnique({
      where: {
        userId_recipeId: {
          userId: userId.trim(),
          recipeId: recipeId.trim(),
        },
      },
    });
    if (!record) return null;
    if (!includeDeleted && (record.status === 'DELETED' || record.deletedAt !== null)) {
      return null;
    }
    return this.toDomain(record);
  }

  async findByRecipeId(recipeId: string, includeHidden = false): Promise<Review[]> {
    const records = await this.prisma.review.findMany({
      where: {
        recipeId: recipeId.trim(),
        deletedAt: null,
        status: includeHidden ? { not: 'DELETED' } : 'VISIBLE',
      },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async findByUserId(userId: string, includeDeleted = false): Promise<Review[]> {
    const records = await this.prisma.review.findMany({
      where: {
        userId: userId.trim(),
        ...(includeDeleted ? {} : { status: { not: 'DELETED' }, deletedAt: null }),
      },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async getRatingSummaryByRecipeId(recipeId: string): Promise<ReviewRatingSummary> {
    const aggregate = await this.prisma.review.aggregate({
      where: {
        recipeId: recipeId.trim(),
        status: 'VISIBLE',
        deletedAt: null,
      },
      _avg: { rating: true },
      _count: { rating: true },
    });

    const totalReviews = aggregate._count.rating;
    const rawAvg = aggregate._avg.rating ?? 0;
    const averageRating = Math.round(rawAvg * 100) / 100;

    return { averageRating, totalReviews };
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.prisma.review.updateMany({
      where: { id, status: { not: 'DELETED' } },
      data: { status: 'DELETED', deletedAt: new Date() },
    });
    return result.count > 0;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.prisma.review.deleteMany({ where: { id } });
    return result.count > 0;
  }

  private toDomain(record: PrismaReview): Review {
    return new Review({
      id: record.id,
      userId: record.userId,
      recipeId: record.recipeId,
      rating: record.rating,
      comment: record.comment,
      status: record.status as ReviewStatus,
      deletedAt: record.deletedAt,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
