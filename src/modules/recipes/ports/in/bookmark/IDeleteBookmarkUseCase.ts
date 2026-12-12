export const DELETE_BOOKMARK_USE_CASE = Symbol('DELETE_BOOKMARK_USE_CASE');

export interface IDeleteBookmarkUseCase {
  removeById(id: string, userId: string): Promise<void>;
  removeByUserAndRecipe(userId: string, recipeId: string): Promise<void>;
}
