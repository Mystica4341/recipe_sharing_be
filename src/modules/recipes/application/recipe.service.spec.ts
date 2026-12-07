import { describe, it, expect, beforeEach } from 'vitest';
import { RecipeService } from './recipe.service.js';
import { InMemoryRecipeRepository } from '../adapters/out/persistence/in-memory-recipe.repository.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/recipe-not-found.exception.js';
import { RecipeDifficulty } from '../domain/enums/recipe/recipe-difficulty.enum.js';

describe('RecipeService (Application Layer)', () => {
  let service: RecipeService;
  let repository: InMemoryRecipeRepository;

  beforeEach(() => {
    repository = new InMemoryRecipeRepository();
    service = new RecipeService(repository);
  });

  it('should create a new recipe successfully', async () => {
    const recipe = await service.execute({
      title: 'Phở Bò',
      description: 'Món phở truyền thống',
      ingredients: [
        { name: 'Thịt bò', amount: 300, unit: 'g' },
        { name: 'Bánh phở', amount: 500, unit: 'g' },
      ],
      steps: [
        { stepNumber: 1, instruction: 'Hầm xương' },
        { stepNumber: 2, instruction: 'Trần bánh phở và thưởng thức' },
      ],
      cookingTimeMinutes: 60,
      difficulty: RecipeDifficulty.MEDIUM,
      servings: 4,
      region: 'Northern Vietnam',
      authorId: 'admin-1',
    });

    expect(recipe.id).toBeDefined();
    expect(recipe.title).toBe('Phở Bò');
    expect(recipe.slug).toBe('pho-bo');
    expect(recipe.cookingTimeMinutes).toBe(60);

    const saved = await repository.findById(recipe.id);
    expect(saved).toEqual(recipe);
  });

  it('should throw RecipeNotFoundException when recipe does not exist', async () => {
    await expect(service.getById('non-existent-id')).rejects.toThrow(RecipeNotFoundException);
  });
});
