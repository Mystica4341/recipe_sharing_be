import { describe, it, expect, beforeEach } from 'vitest';
import { BookmarkService } from './BookmarkService.js';
import { InMemoryBookmarkRepository } from '../adapters/out/persistence/InMemoryBookmarkRepository.js';
import { InMemoryUserRepository } from '../adapters/out/persistence/InMemoryUserRepository.js';
import { InMemoryRecipeRepository } from '../adapters/out/persistence/InMemoryRecipeRepository.js';
import { User } from '../domain/entities/user/User.js';
import { Recipe } from '../domain/entities/recipe/Recipe.js';
import { RecipeIngredient } from '../domain/entities/recipe/RecipeIngredient.js';
import { RecipeStep } from '../domain/entities/recipe/RecipeStep.js';
import { BookmarkAlreadyExistsException } from '../domain/exceptions/bookmark/BookmarkAlreadyExistsException.js';
import { BookmarkNotFoundException } from '../domain/exceptions/bookmark/BookmarkNotFoundException.js';
import { BookmarkAccessDeniedException } from '../domain/exceptions/bookmark/BookmarkAccessDeniedException.js';
import { UserNotFoundException } from '../domain/exceptions/user/UserNotFoundException.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/RecipeNotFoundException.js';

describe('BookmarkService (Application Layer & Use Cases)', () => {
  let service: BookmarkService;
  let userRepo: InMemoryUserRepository;
  let recipeRepo: InMemoryRecipeRepository;
  let user: User;
  let recipe: Recipe;

  beforeEach(async () => {
    const bookmarkRepo = new InMemoryBookmarkRepository();
    userRepo = new InMemoryUserRepository();
    recipeRepo = new InMemoryRecipeRepository();
    service = new BookmarkService(bookmarkRepo, userRepo, recipeRepo);

    user = new User({
      email: 'user@example.com',
      username: 'foodie',
      passwordHash: 'hashed_pw',
      displayName: 'Foodie',
    });
    await userRepo.save(user);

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

  it('should create, check status, count, and retrieve bookmarks', async () => {
    expect(await service.isBookmarked(user.id, recipe.id)).toBe(false);

    const created = await service.create({
      userId: user.id,
      recipeId: recipe.id,
      note: 'Ít hành',
    });

    expect(created.id).toBeDefined();
    expect(created.note).toBe('Ít hành');
    expect(await service.isBookmarked(user.id, recipe.id)).toBe(true);
    expect(await service.countByRecipeId(recipe.id)).toBe(1);
    expect(await service.getByUserId(user.id)).toHaveLength(1);
    expect((await service.getById(created.id)).id).toBe(created.id);
  });

  it('should validate user existence, recipe existence, and prevent duplicate bookmarks', async () => {
    await expect(
      service.create({ userId: 'missing-user', recipeId: recipe.id }),
    ).rejects.toThrow(UserNotFoundException);

    await expect(
      service.create({ userId: user.id, recipeId: 'missing-recipe' }),
    ).rejects.toThrow(RecipeNotFoundException);

    await service.create({ userId: user.id, recipeId: recipe.id });
    await expect(
      service.create({ userId: user.id, recipeId: recipe.id }),
    ).rejects.toThrow(BookmarkAlreadyExistsException);
  });

  it('should enforce ownership when updating note or deleting by ID', async () => {
    const created = await service.create({ userId: user.id, recipeId: recipe.id });

    await expect(service.updateNote(created.id, 'other-user', 'Hack')).rejects.toThrow(
      BookmarkAccessDeniedException,
    );

    const updated = await service.updateNote(created.id, user.id, 'Thêm chanh ớt');
    expect(updated.note).toBe('Thêm chanh ớt');

    await expect(service.removeById(created.id, 'other-user')).rejects.toThrow(
      BookmarkAccessDeniedException,
    );

    await service.removeById(created.id, user.id);
    await expect(service.getById(created.id)).rejects.toThrow(BookmarkNotFoundException);
  });

  it('should remove bookmark by userId and recipeId', async () => {
    await service.create({ userId: user.id, recipeId: recipe.id });
    await service.removeByUserAndRecipe(user.id, recipe.id);

    expect(await service.isBookmarked(user.id, recipe.id)).toBe(false);
    await expect(service.removeByUserAndRecipe(user.id, recipe.id)).rejects.toThrow(
      BookmarkNotFoundException,
    );
  });
});
