import { Bookmark } from '../../../domain/entities/bookmark/bookmark.entity.js';

export const BOOKMARK_REPOSITORY_PORT = Symbol('BOOKMARK_REPOSITORY_PORT');

export interface BookmarkRepositoryPort {
  save(bookmark: Bookmark): Promise<Bookmark>;
  findById(id: string): Promise<Bookmark | null>;
  findByUserAndRecipe(userId: string, recipeId: string): Promise<Bookmark | null>;
  findByUserId(userId: string): Promise<Bookmark[]>;
  countByRecipeId(recipeId: string): Promise<number>;
  delete(id: string): Promise<boolean>;
  deleteByUserAndRecipe(userId: string, recipeId: string): Promise<boolean>;
}
