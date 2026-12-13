import { describe, it, expect, beforeEach } from 'vitest';
import { ReviewService } from './ReviewService.js';
import { InMemoryReviewRepository } from '../adapters/out/persistence/InMemoryReviewRepository.js';
import { InMemoryUserRepository } from '../adapters/out/persistence/InMemoryUserRepository.js';
import { InMemoryRecipeRepository } from '../adapters/out/persistence/InMemoryRecipeRepository.js';
import { User } from '../domain/entities/user/User.js';
import { Recipe } from '../domain/entities/recipe/Recipe.js';
import { RecipeIngredient } from '../domain/entities/recipe/RecipeIngredient.js';
import { RecipeStep } from '../domain/entities/recipe/RecipeStep.js';
import { ReviewStatus } from '../domain/enums/review/ReviewStatus.js';
import { ReviewAlreadyExistsException } from '../domain/exceptions/review/ReviewAlreadyExistsException.js';
import { ReviewAccessDeniedException } from '../domain/exceptions/review/ReviewAccessDeniedException.js';
import { ReviewNotFoundException } from '../domain/exceptions/review/ReviewNotFoundException.js';
import { UserNotFoundException } from '../domain/exceptions/user/UserNotFoundException.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/RecipeNotFoundException.js';

describe('ReviewService (Application Layer & Use Cases)', () => {
  let service: ReviewService;
  let user: User;
  let otherUser: User;
  let recipe: Recipe;

  beforeEach(async () => {
    const reviewRepo = new InMemoryReviewRepository();
    const userRepo = new InMemoryUserRepository();
    const recipeRepo = new InMemoryRecipeRepository();
    service = new ReviewService(reviewRepo, userRepo, recipeRepo);

    user = new User({
      email: 'u1@example.com',
      username: 'userone',
      passwordHash: 'pw1',
      displayName: 'User One',
    });
    otherUser = new User({
      email: 'u2@example.com',
      username: 'usertwo',
      passwordHash: 'pw2',
      displayName: 'User Two',
    });
    await userRepo.save(user);
    await userRepo.save(otherUser);

    recipe = new Recipe({
      title: 'Phở Bò',
      description: 'Món phở truyền thống',
      cookingTimeMinutes: 60,
      servings: 4,
      ingredients: [new RecipeIngredient({ name: 'Thịt bò', amount: 300, unit: 'g' })],
      steps: [new RecipeStep({ stepNumber: 1, instruction: 'Hầm xương' })],
      authorId: user.id,
    });
    await recipeRepo.save(recipe);
  });

  it('should create reviews, calculate summary, and prevent duplicate review per user/recipe', async () => {
    const r1 = await service.create({
      userId: user.id,
      recipeId: recipe.id,
      rating: 5,
      comment: 'Rất ngon!',
    });
    await service.create({
      userId: otherUser.id,
      recipeId: recipe.id,
      rating: 3,
      comment: 'Hơi mặn một chút',
    });

    expect(r1.status).toBe(ReviewStatus.VISIBLE);
    expect(await service.getByRecipeId(recipe.id)).toHaveLength(2);
    expect(await service.getRatingSummary(recipe.id)).toEqual({
      averageRating: 4,
      totalReviews: 2,
    });

    await expect(
      service.create({ userId: user.id, recipeId: recipe.id, rating: 4 }),
    ).rejects.toThrow(ReviewAlreadyExistsException);

    await expect(
      service.create({ userId: 'missing', recipeId: recipe.id, rating: 5 }),
    ).rejects.toThrow(UserNotFoundException);

    await expect(
      service.create({ userId: user.id, recipeId: 'missing', rating: 5 }),
    ).rejects.toThrow(RecipeNotFoundException);
  });

  it('should enforce ownership on update and support admin hide/show/delete/restore', async () => {
    const created = await service.create({
      userId: user.id,
      recipeId: recipe.id,
      rating: 5,
    });

    await expect(
      service.update(created.id, otherUser.id, { rating: 1 }),
    ).rejects.toThrow(ReviewAccessDeniedException);

    const updated = await service.update(created.id, user.id, {
      rating: 4,
      comment: 'Cập nhật lại đánh giá',
    });
    expect(updated.rating).toBe(4);
    expect(updated.comment).toBe('Cập nhật lại đánh giá');

    const hidden = await service.hide(created.id);
    expect(hidden.status).toBe(ReviewStatus.HIDDEN);
    expect(await service.getByRecipeId(recipe.id)).toHaveLength(0);

    const shown = await service.show(created.id);
    expect(shown.status).toBe(ReviewStatus.VISIBLE);

    await expect(service.softDelete(created.id, otherUser.id, false)).rejects.toThrow(
      ReviewAccessDeniedException,
    );

    const deletedByAdmin = await service.softDelete(created.id, 'admin-id', true);
    expect(deletedByAdmin.isDeleted()).toBe(true);
    await expect(service.getById(created.id)).rejects.toThrow(ReviewNotFoundException);

    const restored = await service.restore(created.id);
    expect(restored.status).toBe(ReviewStatus.VISIBLE);
  });
});
