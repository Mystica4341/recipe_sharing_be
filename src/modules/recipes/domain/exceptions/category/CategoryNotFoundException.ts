export class CategoryNotFoundException extends Error {
  constructor(identifier: string) {
    super(`Category '${identifier}' was not found.`);
    this.name = 'CategoryNotFoundException';
  }
}
