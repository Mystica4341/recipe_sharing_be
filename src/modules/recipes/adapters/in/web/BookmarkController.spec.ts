import { describe, it, expect, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BookmarkController } from './BookmarkController.js';
import { BookmarkService } from '../../../application/BookmarkService.js';
import { InMemoryBookmarkRepository } from '../../out/persistence/InMemoryBookmarkRepository.js';
import { InMemoryUserRepository } from '../../out/persistence/InMemoryUserRepository.js';
import { InMemoryRecipeRepository } from '../../out/persistence/InMemoryRecipeRepository.js';
import { User } from '../../../domain/entities/user/User.js';
import { Recipe } from '../../../domain/entities/recipe/Recipe.js';
import { RecipeIngredient } from '../../../domain/entities/recipe/RecipeIngredient.js';
import { RecipeStep } from '../../../domain/entities/recipe/RecipeStep.js';

describe('BookmarkController (Inbound Web Adapter)', () => {
  let controller: BookmarkController;
  let user: User;
  let recipe: Recipe;

  beforeEach(async () => {
    const bookmarkRepo = new InMemoryBookmarkRepository();
    const userRepo = new InMemoryUserRepository();
    const recipeRepo = new InMemoryRecipeRepository();
    const service = new BookmarkService(bookmarkRepo, userRepo, recipeRepo);
    controller = new BookmarkController(service);

    user = new User({
      email: 'cook@example.com',
      username: 'homecook',
      passwordHash: 'hashed_pw',
      displayName: 'Home Cook',
    });
    await userRepo.save(user);

    recipe = new Recipe({
      title: 'Bún Chả Hà Nội',
      description: 'Thịt nướng thơm lừng',
      cookingTimeMinutes: 45,
      servings: 4,
      ingredients: [new RecipeIngredient({ name: 'Thịt ba chỉ', amount: 400, unit: 'g' })],
      steps: [new RecipeStep({ stepNumber: 1, instruction: 'Ướp thịt và nướng than hoa' })],
      authorId: user.id,
    });
    await recipeRepo.save(recipe);
  });

  it('should create, list, check, count, update note, and delete bookmark', async () => {
    const created = await controller.create({
      userId: user.id,
      recipeId: recipe.id,
      note: 'Nướng than hoa thơm hơn',
    });
    expect(created.id).toBeDefined();
    expect(created.note).toBe('Nướng than hoa thơm hơn');

    const status = await controller.checkStatus(user.id, recipe.id);
    expect(status.bookmarked).toBe(true);

    const countRes = await controller.countByRecipe(recipe.id);
    expect(countRes.count).toBe(1);

    const list = await controller.findByUser(user.id);
    expect(list).toHaveLength(1);

    const updated = await controller.updateNote(created.id, {
      userId: user.id,
      note: 'Thêm đu đủ xanh',
    });
    expect(updated.note).toBe('Thêm đu đủ xanh');

    await controller.removeByUserAndRecipe(user.id, recipe.id);
    expect((await controller.checkStatus(user.id, recipe.id)).bookmarked).toBe(false);
  });

  it('should map domain exceptions to HTTP status exceptions (400, 403, 404, 409)', async () => {
    await expect(controller.create({ userId: '', recipeId: recipe.id })).rejects.toThrow(
      BadRequestException,
    );
    await expect(
      controller.create({ userId: 'missing-user', recipeId: recipe.id }),
    ).rejects.toThrow(NotFoundException);

    const created = await controller.create({ userId: user.id, recipeId: recipe.id });
    await expect(controller.create({ userId: user.id, recipeId: recipe.id })).rejects.toThrow(
      ConflictException,
    );

    await expect(
      controller.updateNote(created.id, { userId: 'other-user', note: 'Nope' }),
    ).rejects.toThrow(ForbiddenException);

    await expect(controller.removeById(created.id, 'other-user')).rejects.toThrow(
      ForbiddenException,
    );
  });
});
