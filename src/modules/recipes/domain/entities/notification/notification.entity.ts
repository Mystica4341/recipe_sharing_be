import { NotificationType } from '../../enums/notification/notification-type.enum.js';
import { InvalidNotificationDataException } from '../../exceptions/notification/invalid-notification-data.exception.js';

export interface NotificationProperties {
  id?: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: string | null;
  isRead?: boolean;
  readAt?: Date | null;
  createdAt?: Date;
}

export class Notification {
  private readonly _id: string;
  private readonly _userId: string;
  private readonly _type: NotificationType;
  private readonly _title: string;
  private readonly _message: string;
  private readonly _referenceId: string | null;
  private _isRead: boolean;
  private _readAt: Date | null;
  private readonly _createdAt: Date;

  private static readonly MAX_TITLE_LENGTH = 200;
  private static readonly MAX_MESSAGE_LENGTH = 1000;

  constructor(props: NotificationProperties) {
    this.validate(props);

    this._id = props.id ?? crypto.randomUUID();
    this._userId = props.userId.trim();
    this._type = props.type;
    this._title = props.title.trim();
    this._message = props.message.trim();
    this._referenceId = props.referenceId?.trim() ? props.referenceId.trim() : null;
    this._isRead = props.isRead ?? false;
    this._readAt = this._isRead ? (props.readAt ?? new Date()) : null;
    this._createdAt = props.createdAt ?? new Date();
  }

  private validate(props: NotificationProperties): void {
    if (!props.userId || props.userId.trim().length === 0) {
      throw new InvalidNotificationDataException('User ID cannot be empty');
    }
    if (!Object.values(NotificationType).includes(props.type)) {
      throw new InvalidNotificationDataException(`Invalid notification type: ${props.type}`);
    }
    if (!props.title || props.title.trim().length === 0) {
      throw new InvalidNotificationDataException('Notification title cannot be empty');
    }
    if (props.title.trim().length > Notification.MAX_TITLE_LENGTH) {
      throw new InvalidNotificationDataException(
        `Notification title cannot exceed ${Notification.MAX_TITLE_LENGTH} characters`,
      );
    }
    if (!props.message || props.message.trim().length === 0) {
      throw new InvalidNotificationDataException('Notification message cannot be empty');
    }
    if (props.message.trim().length > Notification.MAX_MESSAGE_LENGTH) {
      throw new InvalidNotificationDataException(
        `Notification message cannot exceed ${Notification.MAX_MESSAGE_LENGTH} characters`,
      );
    }
  }

  // Getters
  get id(): string {
    return this._id;
  }

  get userId(): string {
    return this._userId;
  }

  get type(): NotificationType {
    return this._type;
  }

  get title(): string {
    return this._title;
  }

  get message(): string {
    return this._message;
  }

  get referenceId(): string | null {
    return this._referenceId;
  }

  get isRead(): boolean {
    return this._isRead;
  }

  get readAt(): Date | null {
    return this._readAt;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  // Domain Behaviors
  markAsRead(): void {
    if (this._isRead) {
      return;
    }
    this._isRead = true;
    this._readAt = new Date();
  }

  markAsUnread(): void {
    if (!this._isRead) {
      return;
    }
    this._isRead = false;
    this._readAt = null;
  }

  belongsTo(userId: string): boolean {
    return this._userId === userId.trim();
  }
}
