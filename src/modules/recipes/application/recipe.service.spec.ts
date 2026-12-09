import { describe, it, expect, beforeEach } from 'vitest';
import { RecipeService } from './recipe.service.js';
import { InMemoryRecipeRepository } from '../adapters/out/persistence/in-memory-recipe.repository.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/recipe-not-found.exception.js';
import { RecipeSlugAlreadyExistsException } from '../domain/exceptions/recipe/recipe-slug-already-exists.exception.js';
import { InvalidRecipeDataException } from '../domain/exceptions/recipe/invalid-recipe-data.exception.js';
import { RecipeDifficulty } from '../domain/enums/recipe/recipe-difficulty.enum.js';
import { RecipeStatus } from '../domain/enums/recipe/recipe-status.enum.js';

describe('RecipeService (Application Layer & Use Cases)', () => {
  let service: RecipeService;
  let repository: InMemoryRecipeRepository;

  const phoCommand = {
    title: 'Phở Bò Hà Nội',
    description: 'Món phở truyền thống đậm đà hương vị miền Bắc',
    ingredients: [
      { name: 'Thịt bò tái', amount: 300, unit: 'g' },
      { name: 'Bánh phở', amount: 500, unit: 'g' },
    ],
    steps: [
      { stepNumber: 1, instruction: 'Hầm xương ống' },
      { stepNumber: 2, instruction: 'Trần bánh phở và chan nước dùng' },
    ],
    cookingTimeMinutes: 60,
    difficulty: RecipeDifficulty.MEDIUM,
    servings: 4,
    region: 'Northern Vietnam',
    categories: ['Soup', 'Traditional'],
    tags: ['Beef', 'Breakfast'],
    authorId: 'admin-1',
  };

  const veganSaladCommand = {
    title: 'Gỏi Ngó Sen Chay',
    description: 'Món gỏi chay thanh mát dễ làm',
    ingredients: [
      { name: 'Ngó sen', amount: 250, unit: 'g' },
      { name: 'Đậu hũ chiên', amount: 150, unit: 'g' },
    ],
    steps: [{ stepNumber: 1, instruction: 'Trộn ngó sen với nước mắm chay chua ngọt' }],
    cookingTimeMinutes: 15,
    difficulty: RecipeDifficulty.EASY,
    servings: 2,
    region: 'Southern Vietnam',
    categories: ['Vegan', 'Salad'],
    tags: ['Healthy', 'Quick'],
    authorId: 'admin-1',
  };

  beforeEach(() => {
    repository = new InMemoryRecipeRepository();
    service = new RecipeService(repository);
  });

  describe('CreateRecipeUseCase', () => {
    it('should create a new recipe in DRAFT status and persist it', async () => {
      const recipe = await service.create(phoCommand);

      expect(recipe.id).toBeDefined();
      expect(recipe.title).toBe('Phở Bò Hà Nội');
      expect(recipe.slug).toBe('pho-bo-ha-noi');
      expect(recipe.status).toBe(RecipeStatus.DRAFT);

      const saved = await repository.findById(recipe.id);
      expect(saved).toEqual(recipe);
    });

    it('should throw RecipeSlugAlreadyExistsException on duplicate slug', async () => {
      await service.create(phoCommand);
      await expect(service.create(phoCommand)).rejects.toThrow(RecipeSlugAlreadyExistsException);
    });
  });

  describe('UpdateRecipeUseCase', () => {
    it('should update recipe details, ingredients, and steps', async () => {
      const created = await service.create(phoCommand);

      const updated = await service.update(created.id, {
        title: 'Phở Bò Gia Truyền',
        cookingTimeMinutes: 90,
        difficulty: RecipeDifficulty.HARD,
        ingredients: [{ name: 'Xương ống bò', amount: 1, unit: 'kg' }],
        steps: [{ stepNumber: 1, instruction: 'Ninh xương 6 tiếng' }],
      });

      expect(updated.title).toBe('Phở Bò Gia Truyền');
      expect(updated.slug).toBe('pho-bo-gia-truyen');
      expect(updated.cookingTimeMinutes).toBe(90);
      expect(updated.difficulty).toBe(RecipeDifficulty.HARD);
      expect(updated.ingredients).toHaveLength(1);
      expect(updated.steps).toHaveLength(1);
    });

    it('should reject update when target slug belongs to another recipe without mutating existing entity', async () => {
      const pho = await service.create(phoCommand);
      const salad = await service.create(veganSaladCommand);

      await expect(service.update(salad.id, { slug: pho.slug })).rejects.toThrow(
        RecipeSlugAlreadyExistsException,
      );

      const unchangedSalad = await service.getById(salad.id);
      expect(unchangedSalad.slug).toBe('goi-ngo-sen-chay');
    });

    it('should throw RecipeNotFoundException when updating non-existent recipe', async () => {
      await expect(service.update('missing-id', { title: 'Test' })).rejects.toThrow(
        RecipeNotFoundException,
      );
    });
  });

  describe('ChangeRecipeStatusUseCase', () => {
    it('should publish, hide, and move recipe back to draft', async () => {
      const created = await service.create(phoCommand);

      const published = await service.publish(created.id);
      expect(published.status).toBe(RecipeStatus.PUBLISHED);

      const hidden = await service.hide(created.id);
      expect(hidden.status).toBe(RecipeStatus.HIDDEN);

      const draft = await service.moveToDraft(created.id);
      expect(draft.status).toBe(RecipeStatus.DRAFT);
    });

    it('should reject publishing a recipe without ingredients or steps', async () => {
      const incomplete = await service.create({
        ...phoCommand,
        ingredients: [],
      });

      await expect(service.publish(incomplete.id)).rejects.toThrow(InvalidRecipeDataException);
    });
  });

  describe('DeleteRecipeUseCase', () => {
    it('should soft delete and restore a recipe back to DRAFT', async () => {
      const created = await service.create(phoCommand);
      await service.publish(created.id);

      const deleted = await service.softDelete(created.id);
      expect(deleted.isDeleted()).toBe(true);
      expect(deleted.status).toBe(RecipeStatus.DELETED);

      await expect(service.getById(created.id)).rejects.toThrow(RecipeNotFoundException);

      const deletedRecord = await service.getById(created.id, { includeDeleted: true });
      expect(deletedRecord.isDeleted()).toBe(true);

      const restored = await service.restore(created.id);
      expect(restored.isDeleted()).toBe(false);
      expect(restored.status).toBe(RecipeStatus.DRAFT);
    });
  });

  describe('GetRecipeUseCase (Get, Search, Filter & Top Viewed)', () => {
    it('should fetch recipe by ID or slug and optionally enforce published status & increment views', async () => {
      const created = await service.create(phoCommand);

      // Not published yet -> onlyPublished should throw
      await expect(
        service.getBySlug(created.slug, { onlyPublished: true }),
      ).rejects.toThrow(RecipeNotFoundException);

      await service.publish(created.id);

      const fetched = await service.getBySlug(created.slug, {
        onlyPublished: true,
        incrementView: true,
      });
      expect(fetched.id).toBe(created.id);
      expect(fetched.viewCount).toBe(1);

      const fetchedById = await service.getById(created.id, {
        onlyPublished: true,
        incrementView: true,
      });
      expect(fetchedById.viewCount).toBe(2);
    });

    it('should filter by keyword, category, difficulty, region, cooking time, status and paginate', async () => {
      const pho = await service.create(phoCommand);
      const salad = await service.create(veganSaladCommand);
      await service.publish(pho.id);
      await service.publish(salad.id);

      // Filter by category (Vegan)
      const veganResult = await service.search({
        category: 'vegan',
        status: RecipeStatus.PUBLISHED,
      });
      expect(veganResult.total).toBe(1);
      expect(veganResult.items[0].id).toBe(salad.id);

      // Filter by ingredient keyword ("thịt bò")
      const beefResult = await service.search({ keyword: 'thịt bò' });
      expect(beefResult.total).toBe(1);
      expect(beefResult.items[0].id).toBe(pho.id);

      // Filter by maxCookingTime <= 30 & difficulty EASY
      const quickEasyResult = await service.search({
        maxCookingTime: 30,
        difficulty: RecipeDifficulty.EASY,
      });
      expect(quickEasyResult.total).toBe(1);
      expect(quickEasyResult.items[0].id).toBe(salad.id);

      // Filter by region
      const northResult = await service.search({ region: 'Northern Vietnam' });
      expect(northResult.total).toBe(1);
      expect(northResult.items[0].id).toBe(pho.id);

      // Pagination & sorting by cookingTime ascending
      const page1 = await service.search({ sortBy: 'cookingTime', page: 1, limit: 1 });
      expect(page1.total).toBe(2);
      expect(page1.totalPages).toBe(2);
      expect(page1.items[0].id).toBe(salad.id); // 15 mins before 60 mins
    });

    it('should return top viewed published recipes sorted descending by viewCount', async () => {
      const pho = await service.create(phoCommand);
      const salad = await service.create(veganSaladCommand);
      await service.publish(pho.id);
      await service.publish(salad.id);

      await service.getById(salad.id, { incrementView: true });
      await service.getById(salad.id, { incrementView: true });
      await service.getById(pho.id, { incrementView: true });

      const top = await service.getTopViewed(5);
      expect(top).toHaveLength(2);
      expect(top[0].id).toBe(salad.id);
      expect(top[0].viewCount).toBe(2);
      expect(top[1].id).toBe(pho.id);
      expect(top[1].viewCount).toBe(1);
    });

    it('should throw RecipeNotFoundException when recipe does not exist', async () => {
      await expect(service.getById('non-existent-id')).rejects.toThrow(RecipeNotFoundException);
    });
  });
});
