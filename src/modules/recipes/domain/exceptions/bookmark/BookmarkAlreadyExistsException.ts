export class BookmarkAlreadyExistsException extends Error {
  constructor(userId: string, recipeId: string) {
    super(`User '${userId}' has already bookmarked recipe '${recipeId}'.`);
    this.name = 'BookmarkAlreadyExistsException';
  }
}
