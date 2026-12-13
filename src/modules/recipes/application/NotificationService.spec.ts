import { describe, it, expect, beforeEach } from 'vitest';
import { NotificationService } from './NotificationService.js';
import { InMemoryNotificationRepository } from '../adapters/out/persistence/InMemoryNotificationRepository.js';
import { InMemoryUserRepository } from '../adapters/out/persistence/InMemoryUserRepository.js';
import { User } from '../domain/entities/user/User.js';
import { NotificationType } from '../domain/enums/notification/NotificationType.js';
import { UserNotFoundException } from '../domain/exceptions/user/UserNotFoundException.js';
import { NotificationNotFoundException } from '../domain/exceptions/notification/NotificationNotFoundException.js';
import { NotificationAccessDeniedException } from '../domain/exceptions/notification/NotificationAccessDeniedException.js';

describe('NotificationService (Application Layer & Use Cases)', () => {
  let service: NotificationService;
  let userRepo: InMemoryUserRepository;
  let activeUser: User;
  let bannedUser: User;

  beforeEach(async () => {
    const notificationRepo = new InMemoryNotificationRepository();
    userRepo = new InMemoryUserRepository();
    service = new NotificationService(notificationRepo, userRepo);

    activeUser = new User({
      email: 'active@example.com',
      username: 'activeuser',
      passwordHash: 'pw1',
      displayName: 'Active User',
    });
    bannedUser = new User({
      email: 'banned@example.com',
      username: 'banneduser',
      passwordHash: 'pw2',
      displayName: 'Banned User',
    });
    bannedUser.ban();

    await userRepo.save(activeUser);
    await userRepo.save(bannedUser);
  });

  it('should send targeted notification and broadcast only to active users', async () => {
    const sent = await service.send({
      userId: activeUser.id,
      type: NotificationType.NEW_REVIEW,
      title: 'Đánh giá mới',
      message: 'Có bình luận mới dưới món Phở Bò',
      referenceId: 'recipe-1',
    });
    expect(sent.isRead).toBe(false);

    const broadcasted = await service.broadcastToActiveUsers({
      type: NotificationType.RECIPE_PUBLISHED,
      title: 'Món mới!',
      message: 'Bún Bò Huế vừa ra mắt',
      referenceId: 'recipe-2',
    });
    expect(broadcasted).toHaveLength(1);
    expect(broadcasted[0].userId).toBe(activeUser.id);

    expect(await service.countUnread(activeUser.id)).toBe(2);
    expect(await service.countUnread(bannedUser.id)).toBe(0);

    await expect(
      service.send({
        userId: 'missing-user',
        type: NotificationType.SYSTEM_ANNOUNCEMENT,
        title: 'Hi',
        message: 'Hello',
      }),
    ).rejects.toThrow(UserNotFoundException);
  });

  it('should enforce ownership on read/unread/delete and support markAllAsRead', async () => {
    const sent = await service.send({
      userId: activeUser.id,
      type: NotificationType.SYSTEM_ANNOUNCEMENT,
      title: 'Thông báo',
      message: 'Nội dung',
    });

    await expect(service.markAsRead(sent.id, 'other-user')).rejects.toThrow(
      NotificationAccessDeniedException,
    );

    const read = await service.markAsRead(sent.id, activeUser.id);
    expect(read.isRead).toBe(true);
    expect(read.readAt).toBeInstanceOf(Date);

    const unread = await service.markAsUnread(sent.id, activeUser.id);
    expect(unread.isRead).toBe(false);

    const markedCount = await service.markAllAsRead(activeUser.id);
    expect(markedCount).toBe(1);
    expect(await service.countUnread(activeUser.id)).toBe(0);

    await expect(service.delete(sent.id, 'other-user')).rejects.toThrow(
      NotificationAccessDeniedException,
    );

    await service.delete(sent.id, activeUser.id);
    await expect(service.getById(sent.id)).rejects.toThrow(NotificationNotFoundException);
  });
});
