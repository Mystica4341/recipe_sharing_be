import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryNotificationRepository } from './InMemoryNotificationRepository.js';
import { Notification } from '../../../domain/entities/notification/Notification.js';
import { NotificationType } from '../../../domain/enums/notification/NotificationType.js';

describe('InMemoryNotificationRepository (Outbound Adapter)', () => {
  let repository: InMemoryNotificationRepository;

  beforeEach(() => {
    repository = new InMemoryNotificationRepository();
  });

  it('should save, saveMany, filter unread, count, markAllAsRead, and delete', async () => {
    const n1 = new Notification({
      userId: 'u1',
      type: NotificationType.RECIPE_PUBLISHED,
      title: 'Món mới 1',
      message: 'Phở bò',
    });
    const n2 = new Notification({
      userId: 'u1',
      type: NotificationType.SYSTEM_ANNOUNCEMENT,
      title: 'Món mới 2',
      message: 'Bún chả',
    });

    await repository.saveMany([n1, n2]);

    expect(await repository.findByUserId('u1')).toHaveLength(2);
    expect(await repository.countUnreadByUserId('u1')).toBe(2);

    n1.markAsRead();
    await repository.save(n1);
    expect(await repository.findByUserId('u1', true)).toHaveLength(1);
    expect(await repository.countUnreadByUserId('u1')).toBe(1);

    expect(await repository.markAllAsReadByUserId('u1')).toBe(1);
    expect(await repository.countUnreadByUserId('u1')).toBe(0);

    expect(await repository.delete(n2.id)).toBe(true);
    expect(await repository.findByUserId('u1')).toHaveLength(1);
  });
});
