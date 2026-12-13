import { describe, it, expect, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { RecipeController } from './RecipeController.js';
import { RecipeService } from '../../../application/RecipeService.js';
import { InMemoryRecipeRepository } from '../../out/persistence/InMemoryRecipeRepository.js';
import { RecipeDifficulty } from '../../../domain/enums/recipe/RecipeDifficulty.js';
import { RecipeStatus } from '../../../domain/enums/recipe/RecipeStatus.js';

describe('RecipeController (Inbound Web Adapter)', () => {
  let controller: RecipeController;

  const phoDto = {
    title: 'Phở Bò Hà Nội',
    description: 'Món phở truyền thống đậm đà',
    cookingTimeMinutes: 60,
    difficulty: RecipeDifficulty.MEDIUM,
    servings: 4,
    region: 'Northern Vietnam',
    categories: ['Soup'],
    tags: ['Beef'],
    ingredients: [{ name: 'Thịt bò', amount: 300, unit: 'g' }],
    steps: [{ stepNumber: 1, instruction: 'Hầm xương' }],
    authorId: 'admin-1',
  };

  beforeEach(() => {
    const repository = new InMemoryRecipeRepository();
    const service = new RecipeService(repository);
    controller = new RecipeController(service);
  });

  it('should handle full CRUD, publish/hide/draft, search, slug, top viewed, and soft delete/restore', async () => {
    const created = await controller.create(phoDto);
    expect(created.slug).toBe('pho-bo-ha-noi');
    expect(created.status).toBe(RecipeStatus.DRAFT);

    const updated = await controller.update(created.id, { servings: 6 });
    expect(updated.servings).toBe(6);

    const published = await controller.publish(created.id);
    expect(published.status).toBe(RecipeStatus.PUBLISHED);

    const bySlug = await controller.findBySlug(created.slug, 'true', 'true');
    expect(bySlug.viewCount).toBe(1);

    const searchResult = await controller.search('phở', 'soup', undefined, RecipeDifficulty.MEDIUM);
    expect(searchResult.total).toBe(1);
    expect(searchResult.items[0].id).toBe(created.id);

    const top = await controller.getTopViewed('5');
    expect(top).toHaveLength(1);
    expect(top[0].viewCount).toBe(1);

    const hidden = await controller.hide(created.id);
    expect(hidden.status).toBe(RecipeStatus.HIDDEN);

    const draft = await controller.moveToDraft(created.id);
    expect(draft.status).toBe(RecipeStatus.DRAFT);

    const deleted = await controller.softDelete(created.id);
    expect(deleted.status).toBe(RecipeStatus.DELETED);

    const restored = await controller.restore(created.id);
    expect(restored.status).toBe(RecipeStatus.DRAFT);
  });

  it('should map domain exceptions to HTTP 400, 404, 409', async () => {
    await expect(controller.create({ ...phoDto, title: '  ' })).rejects.toThrow(
      BadRequestException,
    );

    await controller.create(phoDto);
    await expect(controller.create(phoDto)).rejects.toThrow(ConflictException);
    await expect(controller.findOne('missing-id')).rejects.toThrow(NotFoundException);
  });
});
