export class ReviewAlreadyExistsException extends Error {
  public readonly userId: string;
  public readonly recipeId: string;

  constructor(userId: string, recipeId: string) {
    super('You have already reviewed this recipe. You can edit your existing review instead.');
    this.name = 'ReviewAlreadyExistsException';
    this.userId = userId;
    this.recipeId = recipeId;
  }
}
