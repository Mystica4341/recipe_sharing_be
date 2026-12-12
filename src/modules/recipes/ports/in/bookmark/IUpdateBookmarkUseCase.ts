import { Bookmark } from '../../../domain/entities/bookmark/Bookmark.js';

export const UPDATE_BOOKMARK_USE_CASE = Symbol('UPDATE_BOOKMARK_USE_CASE');

export interface IUpdateBookmarkUseCase {
  updateNote(id: string, userId: string, note: string | null): Promise<Bookmark>;
}
