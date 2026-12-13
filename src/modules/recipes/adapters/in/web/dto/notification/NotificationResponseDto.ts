import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Notification } from '../../../../../domain/entities/notification/Notification.js';
import { NotificationType } from '../../../../../domain/enums/notification/NotificationType.js';

export class NotificationResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174333' })
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  userId: string;

  @ApiProperty({ enum: NotificationType, example: NotificationType.RECIPE_PUBLISHED })
  type: NotificationType;

  @ApiProperty({ example: 'Công thức mới vừa xuất bản!' })
  title: string;

  @ApiProperty({ example: 'Khám phá ngay công thức Phở Bò Hà Nội chuẩn vị.' })
  message: string;

  @ApiPropertyOptional({
    example: '987e6543-e21b-12d3-a456-426614174999',
    nullable: true,
  })
  referenceId: string | null;

  @ApiProperty({ example: false })
  isRead: boolean;

  @ApiPropertyOptional({ example: null, nullable: true })
  readAt: string | null;

  @ApiProperty({ example: '2026-12-13T10:00:00.000Z' })
  createdAt: string;

  constructor(notification: Notification) {
    this.id = notification.id;
    this.userId = notification.userId;
    this.type = notification.type;
    this.title = notification.title;
    this.message = notification.message;
    this.referenceId = notification.referenceId;
    this.isRead = notification.isRead;
    this.readAt = notification.readAt ? notification.readAt.toISOString() : null;
    this.createdAt = notification.createdAt.toISOString();
  }

  static fromDomain(notification: Notification): NotificationResponseDto {
    return new NotificationResponseDto(notification);
  }
}
