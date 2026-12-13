import { Notification } from '../../../domain/entities/notification/Notification.js';
import { NotificationType } from '../../../domain/enums/notification/NotificationType.js';

export interface SendNotificationCommand {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: string | null;
}

export interface BroadcastNotificationCommand {
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: string | null;
}

export const SEND_NOTIFICATION_USE_CASE = Symbol('SEND_NOTIFICATION_USE_CASE');

export interface ISendNotificationUseCase {
  send(command: SendNotificationCommand): Promise<Notification>;
  broadcastToActiveUsers(command: BroadcastNotificationCommand): Promise<Notification[]>;
}
