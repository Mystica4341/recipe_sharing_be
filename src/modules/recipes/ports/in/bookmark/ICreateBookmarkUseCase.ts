import { Bookmark } from '../../../domain/entities/bookmark/Bookmark.js';

export interface CreateBookmarkCommand {
  userId: string;
  recipeId: string;
  note?: string | null;
}

export const CREATE_BOOKMARK_USE_CASE = Symbol('CREATE_BOOKMARK_USE_CASE');

export interface ICreateBookmarkUseCase {
  create(command: CreateBookmarkCommand): Promise<Bookmark>;
}
