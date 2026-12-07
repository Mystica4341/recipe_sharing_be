import { describe, it, expect } from 'vitest';
import { Bookmark } from './bookmark.entity.js';
import { InvalidBookmarkDataException } from '../../exceptions/bookmark/invalid-bookmark-data.exception.js';

describe('Bookmark Domain Entity', () => {
  const validProps = {
    userId: 'user-123',
    recipeId: 'recipe-456',
    note: 'Giảm bớt đường khi nấu cho gia đình',
  };

  it('should create a valid bookmark with default id and timestamps', () => {
    const bookmark = new Bookmark(validProps);

    expect(bookmark.id).toBeDefined();
    expect(bookmark.userId).toBe('user-123');
    expect(bookmark.recipeId).toBe('recipe-456');
    expect(bookmark.note).toBe('Giảm bớt đường khi nấu cho gia đình');
    expect(bookmark.createdAt).toBeInstanceOf(Date);
    expect(bookmark.updatedAt).toBeInstanceOf(Date);
    expect(bookmark.belongsTo('user-123')).toBe(true);
    expect(bookmark.belongsTo('other-user')).toBe(false);
  });

  it('should set note to null when omitted or whitespace only', () => {
    const withoutNote = new Bookmark({ userId: 'user-123', recipeId: 'recipe-456' });
    expect(withoutNote.note).toBeNull();

    const blankNote = new Bookmark({ userId: 'user-123', recipeId: 'recipe-456', note: '   ' });
    expect(blankNote.note).toBeNull();
  });

  it('should throw InvalidBookmarkDataException when userId or recipeId is empty', () => {
    expect(() => new Bookmark({ userId: '  ', recipeId: 'recipe-456' })).toThrow(
      InvalidBookmarkDataException,
    );
    expect(() => new Bookmark({ userId: 'user-123', recipeId: '' })).toThrow(
      InvalidBookmarkDataException,
    );
  });

  it('should throw InvalidBookmarkDataException when note exceeds 500 characters', () => {
    const longNote = 'a'.repeat(501);
    expect(() => new Bookmark({ ...validProps, note: longNote })).toThrow(
      InvalidBookmarkDataException,
    );
  });

  it('should update and clear personal note', () => {
    const bookmark = new Bookmark(validProps);

    bookmark.updateNote('Thêm ít gừng nướng cho thơm');
    expect(bookmark.note).toBe('Thêm ít gừng nướng cho thơm');

    bookmark.updateNote(null);
    expect(bookmark.note).toBeNull();

    expect(() => bookmark.updateNote('b'.repeat(501))).toThrow(InvalidBookmarkDataException);
  });
});
