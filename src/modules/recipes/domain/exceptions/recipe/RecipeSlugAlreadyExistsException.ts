export class RecipeSlugAlreadyExistsException extends Error {
  constructor(slug: string) {
    super(`Recipe with slug '${slug}' already exists.`);
    this.name = 'RecipeSlugAlreadyExistsException';
  }
}
