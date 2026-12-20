export class MediaStorageException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MediaStorageException';
  }
}
