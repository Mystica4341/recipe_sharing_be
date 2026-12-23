import { Inject, Injectable, Optional } from '@nestjs/common';
import { CreateUserCommand } from '../ports/in/user/ICreateUserUseCase.js';
import { UpdateUserProfileCommand } from '../ports/in/user/IUpdateUserUseCase.js';
import { IUserService } from '../ports/in/user/IUserService.js';
import {
  NOTIFICATION_SERVICE_PORT,
  type INotificationService,
} from '../ports/in/notification/INotificationService.js';
import {
  MEDIA_SERVICE_PORT,
  type IMediaService,
} from '../ports/in/media/IMediaService.js';
import {
  USER_REPOSITORY_PORT,
  type IUserRepository,
} from '../ports/out/user/IUserRepository.js';
import { NotificationType } from '../domain/enums/notification/NotificationType.js';
import { User } from '../domain/entities/user/User.js';
import { UserRole } from '../domain/enums/user/UserRole.js';
import { UserNotFoundException } from '../domain/exceptions/user/UserNotFoundException.js';
import { UserAlreadyExistsException } from '../domain/exceptions/user/UserAlreadyExistsException.js';

@Injectable()
export class UserService implements IUserService {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: IUserRepository,
    @Optional()
    @Inject(NOTIFICATION_SERVICE_PORT)
    private readonly notificationService?: INotificationService,
    @Optional()
    @Inject(MEDIA_SERVICE_PORT)
    private readonly mediaService?: IMediaService,
  ) {}

  /**
   * Creates a new user after ensuring email and username are unique (including soft-deleted records).
   */
  async create(command: CreateUserCommand): Promise<User> {
    const user = new User({
      email: command.email,
      username: command.username,
      passwordHash: command.passwordHash,
      displayName: command.displayName,
      avatarUrl: command.avatarUrl,
      bio: command.bio,
      phoneNumber: command.phoneNumber,
      role: command.role,
    });

    const existingEmail = await this.userRepository.findByEmail(user.email, true);
    if (existingEmail) {
      throw new UserAlreadyExistsException('email', user.email);
    }

    const existingUsername = await this.userRepository.findByUsername(user.username, true);
    if (existingUsername) {
      throw new UserAlreadyExistsException('username', user.username);
    }

    return await this.userRepository.save(user);
  }

  /** Retrieves a user by ID or throws UserNotFoundException. */
  async getById(id: string, includeDeleted = false): Promise<User> {
    return await this.findExistingOrThrow(id, includeDeleted);
  }

  /** Retrieves a user by normalized email or throws UserNotFoundException. */
  async getByEmail(email: string, includeDeleted = false): Promise<User> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await this.userRepository.findByEmail(normalizedEmail, includeDeleted);
    if (!user) {
      throw new UserNotFoundException(normalizedEmail);
    }
    return user;
  }

  /** Retrieves a user by username or throws UserNotFoundException. */
  async getByUsername(username: string, includeDeleted = false): Promise<User> {
    const normalizedUsername = username.trim();
    const user = await this.userRepository.findByUsername(normalizedUsername, includeDeleted);
    if (!user) {
      throw new UserNotFoundException(normalizedUsername);
    }
    return user;
  }

  /** Retrieves all users (excluding soft-deleted users by default). */
  async getAll(includeDeleted = false): Promise<User[]> {
    return await this.userRepository.findAll(includeDeleted);
  }

  /** Updates user profile details (displayName, bio, avatarUrl, phoneNumber). */
  async updateProfile(id: string, command: UpdateUserProfileCommand): Promise<User> {
    const user = await this.findExistingOrThrow(id);
    const previousAvatarUrl = user.avatarUrl;
    user.updateProfile(command);
    const saved = await this.userRepository.save(user);

    if (
      command.avatarUrl !== undefined &&
      previousAvatarUrl &&
      previousAvatarUrl !== saved.avatarUrl
    ) {
      await this.mediaService?.deleteImageByUrl(previousAvatarUrl);
    }

    return saved;
  }

  /** Updates or clears the user's avatar URL (Cloudinary). */
  async updateAvatar(id: string, avatarUrl: string | null): Promise<User> {
    const user = await this.findExistingOrThrow(id);
    const previousAvatarUrl = user.avatarUrl;
    user.updateAvatar(avatarUrl);
    const saved = await this.userRepository.save(user);

    if (previousAvatarUrl && previousAvatarUrl !== saved.avatarUrl) {
      await this.mediaService?.deleteImageByUrl(previousAvatarUrl);
    }

    return saved;
  }

  /** Changes the user's authorization role (Admin action). */
  async changeRole(id: string, role: UserRole): Promise<User> {
    const user = await this.findExistingOrThrow(id);
    const previousRole = user.role;
    user.changeRole(role);
    const saved = await this.userRepository.save(user);

    if (previousRole !== role) {
      await this.trySendNotification(
        saved.id,
        'Vai trò tài khoản đã được cập nhật',
        `Quản trị viên đã chuyển vai trò tài khoản của bạn từ ${previousRole} sang ${role}.`,
      );
    }

    return saved;
  }

  /** Updates the user's hashed password. */
  async updatePassword(id: string, newPasswordHash: string): Promise<User> {
    const user = await this.findExistingOrThrow(id);
    user.updatePassword(newPasswordHash);
    return await this.userRepository.save(user);
  }

  /** Bans a spam or abusive user account (Admin moderation). */
  async ban(id: string): Promise<User> {
    const user = await this.findExistingOrThrow(id);
    user.ban();
    const saved = await this.userRepository.save(user);

    await this.trySendNotification(
      saved.id,
      'Tài khoản của bạn đã bị tạm khóa',
      'Quản trị viên đã tạm khóa tài khoản của bạn. Vui lòng liên hệ hỗ trợ nếu cần khiếu nại.',
    );

    return saved;
  }

  /** Unbans a previously banned user account (Admin moderation). */
  async unban(id: string): Promise<User> {
    const user = await this.findExistingOrThrow(id);
    user.unban();
    const saved = await this.userRepository.save(user);

    await this.trySendNotification(
      saved.id,
      'Tài khoản của bạn đã được mở khóa',
      'Tài khoản của bạn đã được Quản trị viên mở khóa và hoạt động trở lại bình thường.',
    );

    return saved;
  }

  /** Soft-deletes a user account while preserving relational references. */
  async softDelete(id: string): Promise<User> {
    const user = await this.findExistingOrThrow(id, true);
    user.softDelete();
    return await this.userRepository.save(user);
  }

  /** Restores a soft-deleted user account back to ACTIVE status. */
  async restore(id: string): Promise<User> {
    const user = await this.findExistingOrThrow(id, true);
    user.restore();
    return await this.userRepository.save(user);
  }

  private async findExistingOrThrow(id: string, includeDeleted = false): Promise<User> {
    const user = await this.userRepository.findById(id, includeDeleted);
    if (!user) {
      throw new UserNotFoundException(id);
    }
    return user;
  }

  private async trySendNotification(userId: string, title: string, message: string): Promise<void> {
    if (!this.notificationService) return;
    try {
      await this.notificationService.send({
        userId,
        type: NotificationType.ACCOUNT_STATUS,
        title,
        message,
      });
    } catch {
      // Never block primary user status action if notification fails
    }
  }
}
