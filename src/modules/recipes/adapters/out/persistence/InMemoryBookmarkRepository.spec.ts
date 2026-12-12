import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryBookmarkRepository } from './InMemoryBookmarkRepository.js';
import { Bookmark } from '../../../domain/entities/bookmark/Bookmark.js';

describe('InMemoryBookmarkRepository (Outbound Adapter)', () => {
  let repository: InMemoryBookmarkRepository;

  beforeEach(() => {
    repository = new InMemoryBookmarkRepository();
  });

  it('should save, find by id/user/recipe, count, and delete bookmarks', async () => {
    const bm1 = new Bookmark({ userId: 'user-1', recipeId: 'recipe-1', note: 'Món ngon' });
    const bm2 = new Bookmark({ userId: 'user-2', recipeId: 'recipe-1' });
    const bm3 = new Bookmark({ userId: 'user-1', recipeId: 'recipe-2' });

    await repository.save(bm1);
    await repository.save(bm2);
    await repository.save(bm3);

    expect(await repository.findById(bm1.id)).toEqual(bm1);
    expect(await repository.findByUserAndRecipe('user-1', 'recipe-1')).toEqual(bm1);
    expect(await repository.findByUserId('user-1')).toHaveLength(2);
    expect(await repository.countByRecipeId('recipe-1')).toBe(2);
    expect(await repository.countByRecipeId('recipe-2')).toBe(1);

    expect(await repository.deleteByUserAndRecipe('user-1', 'recipe-1')).toBe(true);
    expect(await repository.deleteByUserAndRecipe('user-1', 'recipe-1')).toBe(false);
    expect(await repository.countByRecipeId('recipe-1')).toBe(1);

    expect(await repository.delete(bm3.id)).toBe(true);
    expect(await repository.findByUserId('user-1')).toHaveLength(0);
  });
});
