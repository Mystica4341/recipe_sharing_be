import { Bookmark } from '../../../domain/entities/bookmark/Bookmark.js';

export const GET_BOOKMARK_USE_CASE = Symbol('GET_BOOKMARK_USE_CASE');

export interface IGetBookmarkUseCase {
  getById(id: string): Promise<Bookmark>;
  getByUserId(userId: string): Promise<Bookmark[]>;
  isBookmarked(userId: string, recipeId: string): Promise<boolean>;
  countByRecipeId(recipeId: string): Promise<number>;
}
