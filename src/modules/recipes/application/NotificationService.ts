import { Inject, Injectable } from '@nestjs/common';
import {
  BroadcastNotificationCommand,
  SendNotificationCommand,
} from '../ports/in/notification/ISendNotificationUseCase.js';
import { INotificationService } from '../ports/in/notification/INotificationService.js';
import {
  NOTIFICATION_REPOSITORY_PORT,
  type INotificationRepository,
} from '../ports/out/notification/INotificationRepository.js';
import {
  USER_REPOSITORY_PORT,
  type IUserRepository,
} from '../ports/out/user/IUserRepository.js';
import { Notification } from '../domain/entities/notification/Notification.js';
import { NotificationNotFoundException } from '../domain/exceptions/notification/NotificationNotFoundException.js';
import { NotificationAccessDeniedException } from '../domain/exceptions/notification/NotificationAccessDeniedException.js';
import { UserNotFoundException } from '../domain/exceptions/user/UserNotFoundException.js';

@Injectable()
export class NotificationService implements INotificationService {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY_PORT)
    private readonly notificationRepository: INotificationRepository,
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: IUserRepository,
  ) {}

  /**
   * Sends a targeted in-app notification to a specific user.
   */
  async send(command: SendNotificationCommand): Promise<Notification> {
    const notification = new Notification({
      userId: command.userId,
      type: command.type,
      title: command.title,
      message: command.message,
      referenceId: command.referenceId,
    });

    const user = await this.userRepository.findById(notification.userId);
    if (!user) {
      throw new UserNotFoundException(notification.userId);
    }

    return await this.notificationRepository.save(notification);
  }

  /**
   * Broadcasts a notification (e.g., new published recipe or announcement) to all active users.
   */
  async broadcastToActiveUsers(command: BroadcastNotificationCommand): Promise<Notification[]> {
    const users = await this.userRepository.findAll(false);
    const activeUsers = users.filter((user) => user.isActive());

    if (activeUsers.length === 0) {
      return [];
    }

    const notifications = activeUsers.map(
      (user) =>
        new Notification({
          userId: user.id,
          type: command.type,
          title: command.title,
          message: command.message,
          referenceId: command.referenceId,
        }),
    );

    return await this.notificationRepository.saveMany(notifications);
  }

  /** Retrieves a single notification by ID or throws NotificationNotFoundException. */
  async getById(id: string): Promise<Notification> {
    const notification = await this.notificationRepository.findById(id);
    if (!notification) {
      throw new NotificationNotFoundException(id);
    }
    return notification;
  }

  /** Lists all notifications (or only unread ones) for a user. */
  async getByUserId(userId: string, onlyUnread = false): Promise<Notification[]> {
    return await this.notificationRepository.findByUserId(userId.trim(), onlyUnread);
  }

  /** Counts unread notifications for the notification bell badge. */
  async countUnread(userId: string): Promise<number> {
    return await this.notificationRepository.countUnreadByUserId(userId.trim());
  }

  /** Marks a single notification as read (owner only). */
  async markAsRead(id: string, userId: string): Promise<Notification> {
    const notification = await this.getById(id);
    if (!notification.belongsTo(userId)) {
      throw new NotificationAccessDeniedException(id, userId);
    }

    notification.markAsRead();
    return await this.notificationRepository.save(notification);
  }

  /** Marks a single notification as unread (owner only). */
  async markAsUnread(id: string, userId: string): Promise<Notification> {
    const notification = await this.getById(id);
    if (!notification.belongsTo(userId)) {
      throw new NotificationAccessDeniedException(id, userId);
    }

    notification.markAsUnread();
    return await this.notificationRepository.save(notification);
  }

  /** Marks all unread notifications of a user as read and returns the updated count. */
  async markAllAsRead(userId: string): Promise<number> {
    return await this.notificationRepository.markAllAsReadByUserId(userId.trim());
  }

  /** Deletes a notification (owner only). */
  async delete(id: string, userId: string): Promise<void> {
    const notification = await this.getById(id);
    if (!notification.belongsTo(userId)) {
      throw new NotificationAccessDeniedException(id, userId);
    }

    await this.notificationRepository.delete(id);
  }
}
