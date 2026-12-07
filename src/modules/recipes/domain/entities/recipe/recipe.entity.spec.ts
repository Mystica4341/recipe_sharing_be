import { describe, it, expect } from 'vitest';
import { Recipe } from './recipe.entity.js';
import { RecipeIngredient } from './recipe-ingredient.entity.js';
import { RecipeStep } from './recipe-step.entity.js';
import { RecipeDifficulty } from '../../enums/recipe/recipe-difficulty.enum.js';
import { RecipeStatus } from '../../enums/recipe/recipe-status.enum.js';
import { InvalidRecipeDataException } from '../../exceptions/recipe/invalid-recipe-data.exception.js';

describe('Recipe Domain Entity', () => {
  const createSampleIngredients = () => [
    new RecipeIngredient({ name: 'Bánh phở', amount: 500, unit: 'g' }),
    new RecipeIngredient({ name: 'Thịt bò tái', amount: 300, unit: 'g' }),
  ];

  const createSampleSteps = () => [
    new RecipeStep({ stepNumber: 2, instruction: 'Trần bánh phở qua nước sôi' }),
    new RecipeStep({
      stepNumber: 1,
      instruction: 'Hầm xương ống trong 4 tiếng',
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/step1.jpg',
    }),
  ];

  const createValidProps = () => ({
    title: 'Phở Bò Hà Nội',
    description: 'Món phở truyền thống đậm đà hương vị Việt',
    thumbnailUrl: 'https://res.cloudinary.com/demo/image/upload/pho.jpg',
    videoUrl: 'https://youtube.com/watch?v=pho-bo',
    cookingTimeMinutes: 60,
    difficulty: RecipeDifficulty.MEDIUM,
    servings: 4,
    region: 'Northern Vietnam',
    categories: ['Soup', 'Traditional'],
    tags: ['Beef', 'Breakfast'],
    ingredients: createSampleIngredients(),
    steps: createSampleSteps(),
    authorId: 'admin-user-1',
  });

  it('should create a valid recipe with auto-generated slug, sorted steps, and default DRAFT status', () => {
    const recipe = new Recipe(createValidProps());

    expect(recipe.id).toBeDefined();
    expect(recipe.title).toBe('Phở Bò Hà Nội');
    expect(recipe.slug).toBe('pho-bo-ha-noi');
    expect(recipe.status).toBe(RecipeStatus.DRAFT);
    expect(recipe.difficulty).toBe(RecipeDifficulty.MEDIUM);
    expect(recipe.region).toBe('Northern Vietnam');
    expect(recipe.categories).toEqual(['Soup', 'Traditional']);
    expect(recipe.tags).toEqual(['Beef', 'Breakfast']);
    expect(recipe.ingredients).toHaveLength(2);
    expect(recipe.steps.map((s) => s.stepNumber)).toEqual([1, 2]);
    expect(recipe.viewCount).toBe(0);
    expect(recipe.isDeleted()).toBe(false);
    expect(recipe.isPublished()).toBe(false);
  });

  it('should throw InvalidRecipeDataException when title is empty or cookingTime/servings invalid', () => {
    expect(() => new Recipe({ ...createValidProps(), title: '   ' })).toThrow(
      InvalidRecipeDataException,
    );
    expect(() => new Recipe({ ...createValidProps(), cookingTimeMinutes: -5 })).toThrow(
      InvalidRecipeDataException,
    );
    expect(() => new Recipe({ ...createValidProps(), servings: 0 })).toThrow(
      InvalidRecipeDataException,
    );
    expect(() => new Recipe({ ...createValidProps(), authorId: '' })).toThrow(
      InvalidRecipeDataException,
    );
  });

  it('should reject duplicate step numbers', () => {
    expect(
      () =>
        new Recipe({
          ...createValidProps(),
          steps: [
            new RecipeStep({ stepNumber: 1, instruction: 'Bước 1' }),
            new RecipeStep({ stepNumber: 1, instruction: 'Bước 1 trùng' }),
          ],
        }),
    ).toThrow(InvalidRecipeDataException);
  });

  it('should validate ingredient and step sub-entities', () => {
    expect(() => new RecipeIngredient({ name: '', amount: 100, unit: 'g' })).toThrow(
      InvalidRecipeDataException,
    );
    expect(() => new RecipeIngredient({ name: 'Muối', amount: -1, unit: 'g' })).toThrow(
      InvalidRecipeDataException,
    );
    expect(() => new RecipeStep({ stepNumber: 0, instruction: 'Bước lỗi' })).toThrow(
      InvalidRecipeDataException,
    );
    expect(() => new RecipeStep({ stepNumber: 1, instruction: '  ' })).toThrow(
      InvalidRecipeDataException,
    );
  });

  it('should publish, hide, and move back to draft properly', () => {
    const recipe = new Recipe(createValidProps());

    recipe.publish();
    expect(recipe.status).toBe(RecipeStatus.PUBLISHED);
    expect(recipe.isPublished()).toBe(true);

    recipe.archive();
    expect(recipe.status).toBe(RecipeStatus.HIDDEN);
    expect(recipe.isPublished()).toBe(false);

    recipe.moveToDraft();
    expect(recipe.status).toBe(RecipeStatus.DRAFT);
  });

  it('should prevent publishing a recipe without ingredients or steps', () => {
    const noIngredients = new Recipe({ ...createValidProps(), ingredients: [] });
    expect(() => noIngredients.publish()).toThrow(InvalidRecipeDataException);

    const noSteps = new Recipe({ ...createValidProps(), steps: [] });
    expect(() => noSteps.publish()).toThrow(InvalidRecipeDataException);
  });

  it('should support soft delete, restore to DRAFT, and block updates while deleted', () => {
    const recipe = new Recipe(createValidProps());
    recipe.publish();

    recipe.softDelete();
    expect(recipe.status).toBe(RecipeStatus.DELETED);
    expect(recipe.deletedAt).toBeInstanceOf(Date);
    expect(recipe.isDeleted()).toBe(true);
    expect(recipe.isPublished()).toBe(false);

    expect(() => recipe.updateDetails({ title: 'New Title' })).toThrow(InvalidRecipeDataException);
    expect(() => recipe.publish()).toThrow(InvalidRecipeDataException);

    recipe.restore();
    expect(recipe.status).toBe(RecipeStatus.DRAFT);
    expect(recipe.deletedAt).toBeNull();
    expect(recipe.isDeleted()).toBe(false);
  });

  it('should update details, ingredients, steps, and increment view count', () => {
    const recipe = new Recipe(createValidProps());

    recipe.updateDetails({
      title: 'Bún Bò Huế',
      difficulty: RecipeDifficulty.HARD,
      region: 'Central Vietnam',
    });
    expect(recipe.title).toBe('Bún Bò Huế');
    expect(recipe.slug).toBe('bun-bo-hue');
    expect(recipe.difficulty).toBe(RecipeDifficulty.HARD);
    expect(recipe.region).toBe('Central Vietnam');

    recipe.updateIngredients([new RecipeIngredient({ name: 'Bún tươi', amount: 400, unit: 'g' })]);
    expect(recipe.ingredients).toHaveLength(1);

    recipe.updateSteps([new RecipeStep({ stepNumber: 1, instruction: 'Ninh giò heo với sả' })]);
    expect(recipe.steps).toHaveLength(1);

    recipe.incrementViewCount();
    expect(recipe.viewCount).toBe(1);
  });
});
