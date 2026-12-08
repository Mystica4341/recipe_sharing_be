export class InvalidReviewDataException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidReviewDataException';
  }
}
