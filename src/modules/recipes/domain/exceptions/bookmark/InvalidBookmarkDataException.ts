export class InvalidBookmarkDataException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidBookmarkDataException';
  }
}
