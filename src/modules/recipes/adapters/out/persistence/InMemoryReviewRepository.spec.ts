import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryReviewRepository } from './InMemoryReviewRepository.js';
import { Review } from '../../../domain/entities/review/Review.js';

describe('InMemoryReviewRepository (Outbound Adapter)', () => {
  let repository: InMemoryReviewRepository;

  beforeEach(() => {
    repository = new InMemoryReviewRepository();
  });

  it('should save, filter visible/hidden/deleted reviews, and calculate average rating', async () => {
    const r1 = new Review({ userId: 'u1', recipeId: 'rec1', rating: 5, comment: 'Tuyệt vời' });
    const r2 = new Review({ userId: 'u2', recipeId: 'rec1', rating: 4 });
    const r3 = new Review({ userId: 'u3', recipeId: 'rec1', rating: 1, comment: 'Spam' });
    r3.hide();

    await repository.save(r1);
    await repository.save(r2);
    await repository.save(r3);

    expect(await repository.findByRecipeId('rec1')).toHaveLength(2);
    expect(await repository.findByRecipeId('rec1', true)).toHaveLength(3);

    const summary = await repository.getRatingSummaryByRecipeId('rec1');
    expect(summary).toEqual({ averageRating: 4.5, totalReviews: 2 });

    expect(await repository.softDelete(r2.id)).toBe(true);
    expect(await repository.findById(r2.id)).toBeNull();
    expect(await repository.findById(r2.id, true)).toEqual(r2);
    expect(await repository.getRatingSummaryByRecipeId('rec1')).toEqual({
      averageRating: 5,
      totalReviews: 1,
    });
  });
});
