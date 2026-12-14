export class RecipeIngredientNotFoundException extends Error {
  constructor(id: string) {
    super(`Recipe ingredient '${id}' was not found.`);
    this.name = 'RecipeIngredientNotFoundException';
  }
}
