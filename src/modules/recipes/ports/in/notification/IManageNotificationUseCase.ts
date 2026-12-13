import { Notification } from '../../../domain/entities/notification/Notification.js';

export const MANAGE_NOTIFICATION_USE_CASE = Symbol('MANAGE_NOTIFICATION_USE_CASE');

export interface IManageNotificationUseCase {
  markAsRead(id: string, userId: string): Promise<Notification>;
  markAsUnread(id: string, userId: string): Promise<Notification>;
  markAllAsRead(userId: string): Promise<number>;
  delete(id: string, userId: string): Promise<void>;
}
