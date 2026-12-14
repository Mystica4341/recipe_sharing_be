export class TagNotFoundException extends Error {
  constructor(identifier: string) {
    super(`Tag '${identifier}' was not found.`);
    this.name = 'TagNotFoundException';
  }
}
