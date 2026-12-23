import { Inject, Injectable, Optional } from '@nestjs/common';
import { CreateReviewCommand } from '../ports/in/review/ICreateReviewUseCase.js';
import { UpdateReviewCommand } from '../ports/in/review/IUpdateReviewUseCase.js';
import { IReviewService } from '../ports/in/review/IReviewService.js';
import {
  NOTIFICATION_SERVICE_PORT,
  type INotificationService,
} from '../ports/in/notification/INotificationService.js';
import {
  REVIEW_REPOSITORY_PORT,
  type IReviewRepository,
  type ReviewRatingSummary,
} from '../ports/out/review/IReviewRepository.js';
import {
  USER_REPOSITORY_PORT,
  type IUserRepository,
} from '../ports/out/user/IUserRepository.js';
import {
  RECIPE_REPOSITORY_PORT,
  type IRecipeRepository,
} from '../ports/out/recipe/IRecipeRepository.js';
import { NotificationType } from '../domain/enums/notification/NotificationType.js';
import { Review } from '../domain/entities/review/Review.js';
import { ReviewNotFoundException } from '../domain/exceptions/review/ReviewNotFoundException.js';
import { ReviewAlreadyExistsException } from '../domain/exceptions/review/ReviewAlreadyExistsException.js';
import { ReviewAccessDeniedException } from '../domain/exceptions/review/ReviewAccessDeniedException.js';
import { UserNotFoundException } from '../domain/exceptions/user/UserNotFoundException.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/RecipeNotFoundException.js';

@Injectable()
export class ReviewService implements IReviewService {
  constructor(
    @Inject(REVIEW_REPOSITORY_PORT)
    private readonly reviewRepository: IReviewRepository,
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: IUserRepository,
    @Inject(RECIPE_REPOSITORY_PORT)
    private readonly recipeRepository: IRecipeRepository,
    @Optional()
    @Inject(NOTIFICATION_SERVICE_PORT)
    private readonly notificationService?: INotificationService,
  ) {}

  /**
   * Creates a 1-5 star review for a recipe (one active review per user per recipe).
   */
  async create(command: CreateReviewCommand): Promise<Review> {
    const review = new Review({
      userId: command.userId,
      recipeId: command.recipeId,
      rating: command.rating,
      comment: command.comment,
    });

    const user = await this.userRepository.findById(review.userId);
    if (!user) {
      throw new UserNotFoundException(review.userId);
    }

    const recipe = await this.recipeRepository.findById(review.recipeId);
    if (!recipe) {
      throw new RecipeNotFoundException(review.recipeId);
    }

    const existing = await this.reviewRepository.findByUserAndRecipe(
      review.userId,
      review.recipeId,
    );
    if (existing) {
      throw new ReviewAlreadyExistsException(review.userId, review.recipeId);
    }

    const saved = await this.reviewRepository.save(review);

    if (this.notificationService && recipe.authorId !== user.id) {
      const snippet = saved.comment ? `: "${saved.comment.slice(0, 120)}"` : '.';
      await this.trySendNotification({
        userId: recipe.authorId,
        type: NotificationType.NEW_REVIEW,
        title: `Đánh giá mới cho "${recipe.title}"`,
        message: `${user.displayName} vừa chấm ${saved.rating}/5 ★${snippet}`,
        referenceId: recipe.id,
      });
    }

    return saved;
  }

  /** Retrieves a single review by ID or throws ReviewNotFoundException. */
  async getById(id: string, includeDeleted = false): Promise<Review> {
    const review = await this.reviewRepository.findById(id, includeDeleted);
    if (!review) {
      throw new ReviewNotFoundException(id);
    }
    return review;
  }

  /** Lists reviews for a recipe (hides moderated/deleted reviews by default). */
  async getByRecipeId(recipeId: string, includeHidden = false): Promise<Review[]> {
    return await this.reviewRepository.findByRecipeId(recipeId.trim(), includeHidden);
  }

  /** Lists all reviews written by a specific user. */
  async getByUserId(userId: string, includeDeleted = false): Promise<Review[]> {
    return await this.reviewRepository.findByUserId(userId.trim(), includeDeleted);
  }

  /** Returns the average star rating and total count of visible reviews for a recipe. */
  async getRatingSummary(recipeId: string): Promise<ReviewRatingSummary> {
    return await this.reviewRepository.getRatingSummaryByRecipeId(recipeId.trim());
  }

  /** Updates rating and/or comment on a review (owner only). */
  async update(id: string, userId: string, command: UpdateReviewCommand): Promise<Review> {
    const review = await this.getById(id);
    if (!review.belongsTo(userId)) {
      throw new ReviewAccessDeniedException(id, userId);
    }

    review.update(command);
    return await this.reviewRepository.save(review);
  }

  /** Hides an inappropriate or spam review (Admin moderation). */
  async hide(id: string): Promise<Review> {
    const review = await this.getById(id);
    review.hide();
    const saved = await this.reviewRepository.save(review);

    if (this.notificationService) {
      const recipe = await this.recipeRepository.findById(saved.recipeId, true);
      await this.trySendNotification({
        userId: saved.userId,
        type: NotificationType.REVIEW_MODERATED,
        title: 'Đánh giá của bạn đã bị ẩn bởi Quản trị viên',
        message: recipe
          ? `Đánh giá của bạn cho công thức "${recipe.title}" hiện đã bị ẩn do vi phạm tiêu chuẩn cộng đồng.`
          : 'Một đánh giá của bạn hiện đã bị ẩn bởi Quản trị viên.',
        referenceId: saved.recipeId,
      });
    }

    return saved;
  }

  /** Restores visibility of a hidden review (Admin moderation). */
  async show(id: string): Promise<Review> {
    const review = await this.getById(id);
    review.show();
    const saved = await this.reviewRepository.save(review);

    if (this.notificationService) {
      const recipe = await this.recipeRepository.findById(saved.recipeId, true);
      await this.trySendNotification({
        userId: saved.userId,
        type: NotificationType.REVIEW_MODERATED,
        title: 'Đánh giá của bạn đã được hiển thị lại',
        message: recipe
          ? `Đánh giá của bạn cho công thức "${recipe.title}" đã được Quản trị viên khôi phục hiển thị.`
          : 'Đánh giá của bạn đã được Quản trị viên khôi phục hiển thị.',
        referenceId: saved.recipeId,
      });
    }

    return saved;
  }

  /** Soft-deletes a review (allowed for review owner or Admin). */
  async softDelete(id: string, userId: string, isAdmin = false): Promise<Review> {
    const review = await this.getById(id, true);
    if (!isAdmin && !review.belongsTo(userId)) {
      throw new ReviewAccessDeniedException(id, userId);
    }

    review.softDelete();
    return await this.reviewRepository.save(review);
  }

  /** Restores a soft-deleted review back to VISIBLE status (Admin action). */
  async restore(id: string): Promise<Review> {
    const review = await this.getById(id, true);
    review.restore();
    return await this.reviewRepository.save(review);
  }

  private async trySendNotification(params: {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    referenceId?: string;
  }): Promise<void> {
    if (!this.notificationService) return;
    try {
      await this.notificationService.send(params);
    } catch {
      // Never block primary review action if notification fails
    }
  }
}
