import { Notification } from '../../../domain/entities/notification/Notification.js';

export const NOTIFICATION_REPOSITORY_PORT = Symbol('NOTIFICATION_REPOSITORY_PORT');

export interface INotificationRepository {
  save(notification: Notification): Promise<Notification>;
  saveMany(notifications: Notification[]): Promise<Notification[]>;
  findById(id: string): Promise<Notification | null>;
  findByUserId(userId: string, onlyUnread?: boolean): Promise<Notification[]>;
  countUnreadByUserId(userId: string): Promise<number>;
  markAllAsReadByUserId(userId: string): Promise<number>;
  delete(id: string): Promise<boolean>;
}
