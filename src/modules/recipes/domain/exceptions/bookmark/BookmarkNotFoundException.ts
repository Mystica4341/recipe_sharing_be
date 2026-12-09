export class BookmarkNotFoundException extends Error {
  constructor(identifier: string) {
    super(`Bookmark '${identifier}' was not found.`);
    this.name = 'BookmarkNotFoundException';
  }
}
