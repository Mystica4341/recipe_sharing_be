import { Injectable } from '@nestjs/common';
import { INotificationRepository } from '../../../ports/out/notification/INotificationRepository.js';
import { Notification } from '../../../domain/entities/notification/Notification.js';

@Injectable()
export class InMemoryNotificationRepository implements INotificationRepository {
  private readonly notifications: Map<string, Notification> = new Map();

  async save(notification: Notification): Promise<Notification> {
    this.notifications.set(notification.id, notification);
    return notification;
  }

  async saveMany(notifications: Notification[]): Promise<Notification[]> {
    for (const notification of notifications) {
      this.notifications.set(notification.id, notification);
    }
    return notifications;
  }

  async findById(id: string): Promise<Notification | null> {
    return this.notifications.get(id) ?? null;
  }

  async findByUserId(userId: string, onlyUnread = false): Promise<Notification[]> {
    const normalizedUserId = userId.trim();
    return Array.from(this.notifications.values())
      .filter((item) => item.userId === normalizedUserId && (!onlyUnread || !item.isRead))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async countUnreadByUserId(userId: string): Promise<number> {
    const normalizedUserId = userId.trim();
    let count = 0;
    for (const item of this.notifications.values()) {
      if (item.userId === normalizedUserId && !item.isRead) {
        count += 1;
      }
    }
    return count;
  }

  async markAllAsReadByUserId(userId: string): Promise<number> {
    const normalizedUserId = userId.trim();
    let updatedCount = 0;
    for (const item of this.notifications.values()) {
      if (item.userId === normalizedUserId && !item.isRead) {
        item.markAsRead();
        this.notifications.set(item.id, item);
        updatedCount += 1;
      }
    }
    return updatedCount;
  }

  async delete(id: string): Promise<boolean> {
    return this.notifications.delete(id);
  }
}
