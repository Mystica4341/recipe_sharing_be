export class CategoryAlreadyExistsException extends Error {
  constructor(field: 'name' | 'slug', value: string) {
    super(`Category with ${field} '${value}' already exists.`);
    this.name = 'CategoryAlreadyExistsException';
  }
}
