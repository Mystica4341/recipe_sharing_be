import { describe, it, expect } from 'vitest';
import { Review } from './review.entity.js';
import { ReviewStatus } from '../../enums/review/review-status.enum.js';
import { InvalidReviewDataException } from '../../exceptions/review/invalid-review-data.exception.js';

describe('Review Domain Entity', () => {
  const validProps = {
    userId: 'user-123',
    recipeId: 'recipe-456',
    rating: 5,
    comment: 'Công thức chuẩn vị Hà Nội, nước dùng rất ngọt thanh!',
  };

  it('should create a valid review with default VISIBLE status', () => {
    const review = new Review(validProps);

    expect(review.id).toBeDefined();
    expect(review.userId).toBe('user-123');
    expect(review.recipeId).toBe('recipe-456');
    expect(review.rating).toBe(5);
    expect(review.comment).toBe('Công thức chuẩn vị Hà Nội, nước dùng rất ngọt thanh!');
    expect(review.status).toBe(ReviewStatus.VISIBLE);
    expect(review.deletedAt).toBeNull();
    expect(review.isVisible()).toBe(true);
    expect(review.isDeleted()).toBe(false);
    expect(review.belongsTo('user-123')).toBe(true);
    expect(review.belongsTo('user-999')).toBe(false);
  });

  it('should allow creating a rating-only review without comment', () => {
    const review = new Review({
      userId: 'user-123',
      recipeId: 'recipe-456',
      rating: 4,
    });
    expect(review.rating).toBe(4);
    expect(review.comment).toBeNull();

    const blankComment = new Review({
      userId: 'user-123',
      recipeId: 'recipe-456',
      rating: 3,
      comment: '   ',
    });
    expect(blankComment.comment).toBeNull();
  });

  it('should throw InvalidReviewDataException for invalid ratings', () => {
    expect(() => new Review({ ...validProps, rating: 0 })).toThrow(InvalidReviewDataException);
    expect(() => new Review({ ...validProps, rating: 6 })).toThrow(InvalidReviewDataException);
    expect(() => new Review({ ...validProps, rating: 4.5 })).toThrow(InvalidReviewDataException);
    expect(() => new Review({ ...validProps, rating: -1 })).toThrow(InvalidReviewDataException);
  });

  it('should throw InvalidReviewDataException when userId, recipeId, or comment is invalid', () => {
    expect(() => new Review({ ...validProps, userId: '  ' })).toThrow(InvalidReviewDataException);
    expect(() => new Review({ ...validProps, recipeId: '' })).toThrow(InvalidReviewDataException);
    expect(() => new Review({ ...validProps, comment: 'a'.repeat(2001) })).toThrow(
      InvalidReviewDataException,
    );
  });

  it('should update rating and comment properly', () => {
    const review = new Review(validProps);

    review.update({ rating: 4, comment: 'Nêm thêm chút nước mắm sẽ đậm hơn' });
    expect(review.rating).toBe(4);
    expect(review.comment).toBe('Nêm thêm chút nước mắm sẽ đậm hơn');

    review.update({ comment: null });
    expect(review.comment).toBeNull();

    expect(() => review.update({ rating: 10 })).toThrow(InvalidReviewDataException);
  });

  it('should support admin moderation (hide/show)', () => {
    const review = new Review(validProps);

    review.hide();
    expect(review.status).toBe(ReviewStatus.HIDDEN);
    expect(review.isVisible()).toBe(false);

    review.show();
    expect(review.status).toBe(ReviewStatus.VISIBLE);
    expect(review.isVisible()).toBe(true);
  });

  it('should support soft delete, restore, and block mutations while deleted', () => {
    const review = new Review(validProps);

    review.softDelete();
    expect(review.status).toBe(ReviewStatus.DELETED);
    expect(review.deletedAt).toBeInstanceOf(Date);
    expect(review.isDeleted()).toBe(true);
    expect(review.isVisible()).toBe(false);

    expect(() => review.update({ rating: 3 })).toThrow(InvalidReviewDataException);
    expect(() => review.hide()).toThrow(InvalidReviewDataException);

    review.restore();
    expect(review.status).toBe(ReviewStatus.VISIBLE);
    expect(review.deletedAt).toBeNull();
    expect(review.isDeleted()).toBe(false);
    expect(review.isVisible()).toBe(true);
  });
});
