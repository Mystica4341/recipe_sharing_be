export class TagAlreadyExistsException extends Error {
  constructor(field: 'name' | 'slug', value: string) {
    super(`Tag with ${field} '${value}' already exists.`);
    this.name = 'TagAlreadyExistsException';
  }
}
