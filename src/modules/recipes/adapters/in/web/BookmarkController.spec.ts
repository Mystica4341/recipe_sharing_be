import { describe, it, expect, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BookmarkController } from './BookmarkController.js';
import { BookmarkService } from '../../../application/BookmarkService.js';
import {
  FakeBookmarkRepository,
  FakeRecipeRepository,
  FakeUserRepository,
} from '../../../../../../test/fakes/FakeRepositories.js';
import { User } from '../../../domain/entities/user/User.js';
import { Recipe } from '../../../domain/entities/recipe/Recipe.js';
import { RecipeIngredient } from '../../../domain/entities/recipe/RecipeIngredient.js';
import { RecipeStep } from '../../../domain/entities/recipe/RecipeStep.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { UserStatus } from '../../../domain/enums/user/UserStatus.js';
import { AuthenticatedUser } from '../../../../../shared/auth/AuthenticatedUser.js';

describe('BookmarkController (Inbound Web Adapter)', () => {
  let controller: BookmarkController;
  let user: User;
  let authUser: AuthenticatedUser;
  let otherAuthUser: AuthenticatedUser;
  let recipe: Recipe;

  beforeEach(async () => {
    const bookmarkRepo = new FakeBookmarkRepository();
    const userRepo = new FakeUserRepository();
    const recipeRepo = new FakeRecipeRepository();
    const service = new BookmarkService(bookmarkRepo, userRepo, recipeRepo);
    controller = new BookmarkController(service);

    user = new User({
      email: 'cook@example.com',
      username: 'homecook',
      passwordHash: 'hashed_pw',
      displayName: 'Home Cook',
    });
    await userRepo.save(user);

    authUser = {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
    };

    otherAuthUser = {
      id: 'other-user',
      email: 'other@example.com',
      username: 'other',
      displayName: 'Other User',
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
    };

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
    const created = await controller.create(
      {
        userId: user.id,
        recipeId: recipe.id,
        note: 'Nướng than hoa thơm hơn',
      },
      authUser,
    );
    expect(created.id).toBeDefined();
    expect(created.note).toBe('Nướng than hoa thơm hơn');

    const status = await controller.checkStatus(authUser, recipe.id);
    expect(status.bookmarked).toBe(true);

    const countRes = await controller.countByRecipe(recipe.id);
    expect(countRes.count).toBe(1);

    const list = await controller.findByUser(user.id, authUser);
    expect(list).toHaveLength(1);

    const updated = await controller.updateNote(
      created.id,
      { userId: user.id, note: 'Thêm đu đủ xanh' },
      authUser,
    );
    expect(updated.note).toBe('Thêm đu đủ xanh');

    await controller.removeByUserAndRecipe(recipe.id, authUser);
    expect((await controller.checkStatus(authUser, recipe.id)).bookmarked).toBe(false);
  });

  it('should map domain exceptions to HTTP status exceptions (400, 403, 404, 409)', async () => {
    await expect(
      controller.create({ userId: '', recipeId: '' }, authUser),
    ).rejects.toThrow(BadRequestException);

    await expect(
      controller.create({ userId: 'missing-user', recipeId: recipe.id }, otherAuthUser),
    ).rejects.toThrow(NotFoundException);

    const created = await controller.create({ userId: user.id, recipeId: recipe.id }, authUser);
    await expect(
      controller.create({ userId: user.id, recipeId: recipe.id }, authUser),
    ).rejects.toThrow(ConflictException);

    await expect(
      controller.updateNote(created.id, { userId: 'other-user', note: 'Nope' }, otherAuthUser),
    ).rejects.toThrow(ForbiddenException);

    await expect(controller.removeById(created.id, otherAuthUser)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
