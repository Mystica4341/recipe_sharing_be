import { describe, it, expect, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ReviewController } from './ReviewController.js';
import { ReviewService } from '../../../application/ReviewService.js';
import { InMemoryReviewRepository } from '../../out/persistence/InMemoryReviewRepository.js';
import { InMemoryUserRepository } from '../../out/persistence/InMemoryUserRepository.js';
import { InMemoryRecipeRepository } from '../../out/persistence/InMemoryRecipeRepository.js';
import { User } from '../../../domain/entities/user/User.js';
import { Recipe } from '../../../domain/entities/recipe/Recipe.js';
import { RecipeIngredient } from '../../../domain/entities/recipe/RecipeIngredient.js';
import { RecipeStep } from '../../../domain/entities/recipe/RecipeStep.js';
import { ReviewStatus } from '../../../domain/enums/review/ReviewStatus.js';

describe('ReviewController (Inbound Web Adapter)', () => {
  let controller: ReviewController;
  let user: User;
  let recipe: Recipe;

  beforeEach(async () => {
    const reviewRepo = new InMemoryReviewRepository();
    const userRepo = new InMemoryUserRepository();
    const recipeRepo = new InMemoryRecipeRepository();
    const service = new ReviewService(reviewRepo, userRepo, recipeRepo);
    controller = new ReviewController(service);

    user = new User({
      email: 'reviewer@example.com',
      username: 'reviewer',
      passwordHash: 'pw',
      displayName: 'Reviewer',
    });
    await userRepo.save(user);

    recipe = new Recipe({
      title: 'Cơm Tấm Sườn',
      description: 'Cơm tấm Sài Gòn',
      cookingTimeMinutes: 40,
      servings: 2,
      ingredients: [new RecipeIngredient({ name: 'Sườn cốt lết', amount: 300, unit: 'g' })],
      steps: [new RecipeStep({ stepNumber: 1, instruction: 'Ướp và nướng sườn' })],
      authorId: user.id,
    });
    await recipeRepo.save(recipe);
  });

  it('should create, summarize, update, moderate, and delete/restore review', async () => {
    const created = await controller.create({
      userId: user.id,
      recipeId: recipe.id,
      rating: 5,
      comment: 'Ngon xuất sắc!',
    });
    expect(created.rating).toBe(5);

    const summary = await controller.getRatingSummary(recipe.id);
    expect(summary).toEqual({ recipeId: recipe.id, averageRating: 5, totalReviews: 1 });

    const updated = await controller.update(created.id, {
      userId: user.id,
      rating: 4,
    });
    expect(updated.rating).toBe(4);

    const hidden = await controller.hide(created.id);
    expect(hidden.status).toBe(ReviewStatus.HIDDEN);

    const shown = await controller.show(created.id);
    expect(shown.status).toBe(ReviewStatus.VISIBLE);

    const deleted = await controller.softDelete(created.id, user.id);
    expect(deleted.status).toBe(ReviewStatus.DELETED);

    const restored = await controller.restore(created.id);
    expect(restored.status).toBe(ReviewStatus.VISIBLE);
  });

  it('should map domain exceptions to HTTP 400, 403, 404, 409', async () => {
    await expect(
      controller.create({ userId: user.id, recipeId: recipe.id, rating: 9 }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      controller.create({ userId: 'missing-user', recipeId: recipe.id, rating: 5 }),
    ).rejects.toThrow(NotFoundException);

    const created = await controller.create({
      userId: user.id,
      recipeId: recipe.id,
      rating: 5,
    });
    await expect(
      controller.create({ userId: user.id, recipeId: recipe.id, rating: 4 }),
    ).rejects.toThrow(ConflictException);

    await expect(
      controller.update(created.id, { userId: 'other-user', rating: 2 }),
    ).rejects.toThrow(ForbiddenException);
  });
});
