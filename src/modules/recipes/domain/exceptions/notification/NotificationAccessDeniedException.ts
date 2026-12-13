export class NotificationAccessDeniedException extends Error {
  constructor(notificationId: string, userId: string) {
    super(
      `User '${userId}' does not have permission to access or modify notification '${notificationId}'.`,
    );
    this.name = 'NotificationAccessDeniedException';
  }
}
