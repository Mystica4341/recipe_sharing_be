import { Inject, Injectable } from '@nestjs/common';
import { CreateUserCommand } from '../ports/in/user/ICreateUserUseCase.js';
import { UpdateUserProfileCommand } from '../ports/in/user/IUpdateUserUseCase.js';
import { IUserService } from '../ports/in/user/IUserService.js';
import {
  USER_REPOSITORY_PORT,
  type IUserRepository,
} from '../ports/out/user/IUserRepository.js';
import { User } from '../domain/entities/user/User.js';
import { UserRole } from '../domain/enums/user/UserRole.js';
import { UserNotFoundException } from '../domain/exceptions/user/UserNotFoundException.js';
import { UserAlreadyExistsException } from '../domain/exceptions/user/UserAlreadyExistsException.js';

@Injectable()
export class UserService implements IUserService {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: IUserRepository,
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
    user.updateProfile(command);
    return await this.userRepository.save(user);
  }

  /** Updates or clears the user's avatar URL (Cloudinary). */
  async updateAvatar(id: string, avatarUrl: string | null): Promise<User> {
    const user = await this.findExistingOrThrow(id);
    user.updateAvatar(avatarUrl);
    return await this.userRepository.save(user);
  }

  /** Changes the user's authorization role (Admin action). */
  async changeRole(id: string, role: UserRole): Promise<User> {
    const user = await this.findExistingOrThrow(id);
    user.changeRole(role);
    return await this.userRepository.save(user);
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
    return await this.userRepository.save(user);
  }

  /** Unbans a previously banned user account (Admin moderation). */
  async unban(id: string): Promise<User> {
    const user = await this.findExistingOrThrow(id);
    user.unban();
    return await this.userRepository.save(user);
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
}
