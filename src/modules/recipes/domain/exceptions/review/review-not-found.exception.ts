export class ReviewNotFoundException extends Error {
  constructor(identifier: string) {
    super(`Review '${identifier}' was not found.`);
    this.name = 'ReviewNotFoundException';
  }
}
