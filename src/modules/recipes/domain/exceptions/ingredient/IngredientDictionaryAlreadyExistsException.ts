export class IngredientDictionaryAlreadyExistsException extends Error {
  constructor(name: string) {
    super(`Ingredient '${name}' already exists in the dictionary.`);
    this.name = 'IngredientDictionaryAlreadyExistsException';
  }
}
