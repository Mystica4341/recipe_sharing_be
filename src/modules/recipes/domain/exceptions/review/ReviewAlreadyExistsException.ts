export class ReviewAlreadyExistsException extends Error {
  constructor(userId: string, recipeId: string) {
    super(`User '${userId}' has already reviewed recipe '${recipeId}'.`);
    this.name = 'ReviewAlreadyExistsException';
  }
}
