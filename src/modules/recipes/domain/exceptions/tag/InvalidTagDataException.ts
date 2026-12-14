export class InvalidTagDataException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidTagDataException';
  }
}
