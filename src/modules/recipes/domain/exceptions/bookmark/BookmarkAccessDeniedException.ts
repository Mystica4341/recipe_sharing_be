export class BookmarkAccessDeniedException extends Error {
  constructor(bookmarkId: string, userId: string) {
    super(`User '${userId}' does not have permission to modify bookmark '${bookmarkId}'.`);
    this.name = 'BookmarkAccessDeniedException';
  }
}
