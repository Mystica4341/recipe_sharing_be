import { Notification } from '../../../domain/entities/notification/Notification.js';

export const GET_NOTIFICATION_USE_CASE = Symbol('GET_NOTIFICATION_USE_CASE');

export interface IGetNotificationUseCase {
  getById(id: string): Promise<Notification>;
  getByUserId(userId: string, onlyUnread?: boolean): Promise<Notification[]>;
  countUnread(userId: string): Promise<number>;
}
