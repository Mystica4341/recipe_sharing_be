export class IngredientDictionaryNotFoundException extends Error {
  constructor(identifier: string) {
    super(`Ingredient dictionary entry '${identifier}' was not found.`);
    this.name = 'IngredientDictionaryNotFoundException';
  }
}
