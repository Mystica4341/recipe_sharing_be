export class InvalidMediaFileException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidMediaFileException';
  }
}
