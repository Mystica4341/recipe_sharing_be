export class InvalidRecipeDataException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidRecipeDataException';
  }
}
