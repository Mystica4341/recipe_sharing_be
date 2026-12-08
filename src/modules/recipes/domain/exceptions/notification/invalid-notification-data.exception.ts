export class InvalidNotificationDataException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidNotificationDataException';
  }
}
