import { describe, it, expect, beforeEach } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { NotificationController } from './NotificationController.js';
import { NotificationService } from '../../../application/NotificationService.js';
import {
  FakeNotificationRepository,
  FakeUserRepository,
} from '../../../../../../test/fakes/FakeRepositories.js';
import { User } from '../../../domain/entities/user/User.js';
import { NotificationType } from '../../../domain/enums/notification/NotificationType.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { UserStatus } from '../../../domain/enums/user/UserStatus.js';
import { AuthenticatedUser } from '../../../../../shared/auth/AuthenticatedUser.js';

describe('NotificationController (Inbound Web Adapter)', () => {
  let controller: NotificationController;
  let user: User;
  let authUser: AuthenticatedUser;
  let otherAuthUser: AuthenticatedUser;

  beforeEach(async () => {
    const notificationRepo = new FakeNotificationRepository();
    const userRepo = new FakeUserRepository();
    const service = new NotificationService(notificationRepo, userRepo);
    controller = new NotificationController(service);

    user = new User({
      email: 'notify@example.com',
      username: 'notifyuser',
      passwordHash: 'pw',
      displayName: 'Notify User',
    });
    await userRepo.save(user);

    authUser = {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
    };

    otherAuthUser = {
      id: 'other-user',
      email: 'other@example.com',
      username: 'other',
      displayName: 'Other User',
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
    };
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

    expect((await controller.countUnread(user.id, authUser)).unreadCount).toBe(2);
    expect(await controller.findByUser(user.id, authUser, 'true')).toHaveLength(2);

    const read = await controller.markAsRead(sent.id, authUser);
    expect(read.isRead).toBe(true);

    const markAll = await controller.markAllAsRead(user.id, authUser);
    expect(markAll.markedCount).toBe(1);
    expect((await controller.countUnread(user.id, authUser)).unreadCount).toBe(0);

    await controller.delete(sent.id, authUser);
    expect(await controller.findByUser(user.id, authUser)).toHaveLength(1);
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

    await expect(controller.markAsRead(sent.id, otherAuthUser)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
