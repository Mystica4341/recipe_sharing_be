import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import { INotificationRepository } from '../../../ports/out/notification/INotificationRepository.js';
import { Notification } from '../../../domain/entities/notification/Notification.js';
import { NotificationType } from '../../../domain/enums/notification/NotificationType.js';
import type { Notification as PrismaNotification } from '../../../../../generated/prisma/client.js';

@Injectable()
export class PrismaNotificationRepository implements INotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(notification: Notification): Promise<Notification> {
    const record = await this.prisma.notification.upsert({
      where: { id: notification.id },
      create: {
        id: notification.id,
        userId: notification.userId,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        referenceId: notification.referenceId,
        isRead: notification.isRead,
        readAt: notification.readAt,
        createdAt: notification.createdAt,
      },
      update: {
        isRead: notification.isRead,
        readAt: notification.readAt,
      },
    });
    return this.toDomain(record);
  }

  async saveMany(notifications: Notification[]): Promise<Notification[]> {
    if (notifications.length === 0) {
      return [];
    }

    await this.prisma.notification.createMany({
      data: notifications.map((item) => ({
        id: item.id,
        userId: item.userId,
        type: item.type,
        title: item.title,
        message: item.message,
        referenceId: item.referenceId,
        isRead: item.isRead,
        readAt: item.readAt,
        createdAt: item.createdAt,
      })),
    });

    return notifications;
  }

  async findById(id: string): Promise<Notification | null> {
    const record = await this.prisma.notification.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findByUserId(userId: string, onlyUnread = false): Promise<Notification[]> {
    const records = await this.prisma.notification.findMany({
      where: {
        userId: userId.trim(),
        ...(onlyUnread ? { isRead: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async countUnreadByUserId(userId: string): Promise<number> {
    return await this.prisma.notification.count({
      where: {
        userId: userId.trim(),
        isRead: false,
      },
    });
  }

  async markAllAsReadByUserId(userId: string): Promise<number> {
    const result = await this.prisma.notification.updateMany({
      where: {
        userId: userId.trim(),
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
    return result.count;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.prisma.notification.deleteMany({ where: { id } });
    return result.count > 0;
  }

  private toDomain(record: PrismaNotification): Notification {
    return new Notification({
      id: record.id,
      userId: record.userId,
      type: record.type as NotificationType,
      title: record.title,
      message: record.message,
      referenceId: record.referenceId,
      isRead: record.isRead,
      readAt: record.readAt,
      createdAt: record.createdAt,
    });
  }
}
