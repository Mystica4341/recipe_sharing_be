export class InvalidIngredientDictionaryDataException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidIngredientDictionaryDataException';
  }
}
