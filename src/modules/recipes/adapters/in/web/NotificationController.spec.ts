import { describe, it, expect, beforeEach } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { NotificationController } from './NotificationController.js';
import { NotificationService } from '../../../application/NotificationService.js';
import { InMemoryNotificationRepository } from '../../out/persistence/InMemoryNotificationRepository.js';
import { InMemoryUserRepository } from '../../out/persistence/InMemoryUserRepository.js';
import { User } from '../../../domain/entities/user/User.js';
import { NotificationType } from '../../../domain/enums/notification/NotificationType.js';

describe('NotificationController (Inbound Web Adapter)', () => {
  let controller: NotificationController;
  let user: User;

  beforeEach(async () => {
    const notificationRepo = new InMemoryNotificationRepository();
    const userRepo = new InMemoryUserRepository();
    const service = new NotificationService(notificationRepo, userRepo);
    controller = new NotificationController(service);

    user = new User({
      email: 'notify@example.com',
      username: 'notifyuser',
      passwordHash: 'pw',
      displayName: 'Notify User',
    });
    await userRepo.save(user);
  });

  it('should send, broadcast, list, count unread, toggle read status, and delete', async () => {
    const sent = await controller.send({
      userId: user.id,
      type: NotificationType.RECIPE_PUBLISHED,
      title: 'Công thức mới',
      message: 'Xem ngay món Bún Riêu',
      referenceId: 'rec-1',
    });
    expect(sent.isRead).toBe(false);

    const broadcasted = await controller.broadcast({
      type: NotificationType.SYSTEM_ANNOUNCEMENT,
      title: 'Chào tuần mới',
      message: 'Gợi ý thực đơn 7 ngày',
    });
    expect(broadcasted).toHaveLength(1);

    expect((await controller.countUnread(user.id)).unreadCount).toBe(2);
    expect(await controller.findByUser(user.id, 'true')).toHaveLength(2);

    const read = await controller.markAsRead(sent.id, user.id);
    expect(read.isRead).toBe(true);

    const markAll = await controller.markAllAsRead(user.id);
    expect(markAll.markedCount).toBe(1);
    expect((await controller.countUnread(user.id)).unreadCount).toBe(0);

    await controller.delete(sent.id, user.id);
    expect(await controller.findByUser(user.id)).toHaveLength(1);
  });

  it('should map domain exceptions to HTTP 400, 403, 404', async () => {
    await expect(
      controller.send({
        userId: user.id,
        type: NotificationType.SYSTEM_ANNOUNCEMENT,
        title: '   ',
        message: 'Empty title',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      controller.send({
        userId: 'missing-user',
        type: NotificationType.SYSTEM_ANNOUNCEMENT,
        title: 'Hi',
        message: 'Hello',
      }),
    ).rejects.toThrow(NotFoundException);

    const sent = await controller.send({
      userId: user.id,
      type: NotificationType.SYSTEM_ANNOUNCEMENT,
      title: 'Hi',
      message: 'Hello',
    });

    await expect(controller.markAsRead(sent.id, 'other-user')).rejects.toThrow(ForbiddenException);
  });
});
