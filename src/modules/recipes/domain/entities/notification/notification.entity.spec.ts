import { describe, it, expect } from 'vitest';
import { Notification } from './notification.entity.js';
import { NotificationType } from '../../enums/notification/notification-type.enum.js';
import { InvalidNotificationDataException } from '../../exceptions/notification/invalid-notification-data.exception.js';

describe('Notification Domain Entity', () => {
  const validProps = {
    userId: 'user-123',
    type: NotificationType.RECIPE_PUBLISHED,
    title: 'Công thức mới vừa ra mắt!',
    message: 'Khám phá ngay công thức Phở Bò Hà Nội chuẩn vị.',
    referenceId: 'recipe-456',
  };

  it('should create a valid unread notification by default', () => {
    const notification = new Notification(validProps);

    expect(notification.id).toBeDefined();
    expect(notification.userId).toBe('user-123');
    expect(notification.type).toBe(NotificationType.RECIPE_PUBLISHED);
    expect(notification.title).toBe('Công thức mới vừa ra mắt!');
    expect(notification.message).toBe('Khám phá ngay công thức Phở Bò Hà Nội chuẩn vị.');
    expect(notification.referenceId).toBe('recipe-456');
    expect(notification.isRead).toBe(false);
    expect(notification.readAt).toBeNull();
    expect(notification.createdAt).toBeInstanceOf(Date);
    expect(notification.belongsTo('user-123')).toBe(true);
    expect(notification.belongsTo('other-user')).toBe(false);
  });

  it('should default referenceId to null when omitted or blank', () => {
    const notification = new Notification({
      userId: 'user-123',
      type: NotificationType.SYSTEM_ANNOUNCEMENT,
      title: 'Thông báo hệ thống',
      message: 'Hệ thống sẽ bảo trì lúc 2h sáng.',
      referenceId: '   ',
    });

    expect(notification.referenceId).toBeNull();
  });

  it('should throw InvalidNotificationDataException for invalid fields', () => {
    expect(() => new Notification({ ...validProps, userId: '  ' })).toThrow(
      InvalidNotificationDataException,
    );
    expect(() => new Notification({ ...validProps, title: '' })).toThrow(
      InvalidNotificationDataException,
    );
    expect(() => new Notification({ ...validProps, title: 'a'.repeat(201) })).toThrow(
      InvalidNotificationDataException,
    );
    expect(() => new Notification({ ...validProps, message: '   ' })).toThrow(
      InvalidNotificationDataException,
    );
    expect(() => new Notification({ ...validProps, message: 'b'.repeat(1001) })).toThrow(
      InvalidNotificationDataException,
    );
    expect(
      () =>
        new Notification({
          ...validProps,
          type: 'UNKNOWN_TYPE' as NotificationType,
        }),
    ).toThrow(InvalidNotificationDataException);
  });

  it('should mark notification as read and unread properly', () => {
    const notification = new Notification(validProps);

    notification.markAsRead();
    expect(notification.isRead).toBe(true);
    expect(notification.readAt).toBeInstanceOf(Date);

    const firstReadAt = notification.readAt;
    notification.markAsRead(); // Idempotent
    expect(notification.readAt).toBe(firstReadAt);

    notification.markAsUnread();
    expect(notification.isRead).toBe(false);
    expect(notification.readAt).toBeNull();
  });
});
