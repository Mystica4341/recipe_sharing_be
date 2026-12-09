import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UserService } from './UserService.js';
import { type IUserRepository } from '../ports/out/user/IUserRepository.js';
import { User } from '../domain/entities/user/User.js';
import { UserRole } from '../domain/enums/user/UserRole.js';
import { UserStatus } from '../domain/enums/user/UserStatus.js';
import { UserNotFoundException } from '../domain/exceptions/user/UserNotFoundException.js';
import { UserAlreadyExistsException } from '../domain/exceptions/user/UserAlreadyExistsException.js';

describe('UserService (Application Layer & Use Cases)', () => {
  let service: UserService;
  let store: Map<string, User>;
  let saveSpy: ReturnType<typeof vi.fn<(user: User) => Promise<User>>>;
  let mockRepo: IUserRepository;

  const validCommand = {
    email: 'Chef.Viet@Example.com',
    username: 'chefviet',
    passwordHash: 'hashed_password_123',
    displayName: 'Chef Việt',
    avatarUrl: 'https://res.cloudinary.com/demo/image/upload/avatar.jpg',
    bio: 'Đam mê ẩm thực Việt',
  };

  beforeEach(() => {
    store = new Map<string, User>();
    saveSpy = vi.fn(async (user: User) => {
      store.set(user.id, user);
      return user;
    });
    mockRepo = {
      save: saveSpy,
      findById: vi.fn(async (id: string, includeDeleted = false) => {
        const user = store.get(id);
        if (!user || (!includeDeleted && user.isDeleted())) {
          return null;
        }
        return user;
      }),
      findByEmail: vi.fn(async (email: string, includeDeleted = false) => {
        for (const user of store.values()) {
          if (user.email === email && (includeDeleted || !user.isDeleted())) {
            return user;
          }
        }
        return null;
      }),
      findByUsername: vi.fn(async (username: string, includeDeleted = false) => {
        for (const user of store.values()) {
          if (user.username === username && (includeDeleted || !user.isDeleted())) {
            return user;
          }
        }
        return null;
      }),
      findAll: vi.fn(async (includeDeleted = false) => {
        const all = Array.from(store.values());
        return includeDeleted ? all : all.filter((u) => !u.isDeleted());
      }),
      softDelete: vi.fn(async (id: string) => {
        const user = store.get(id);
        if (!user) return false;
        user.softDelete();
        return true;
      }),
      restore: vi.fn(async (id: string) => {
        const user = store.get(id);
        if (!user) return false;
        user.restore();
        return true;
      }),
    };

    service = new UserService(mockRepo);
  });

  describe('ICreateUserUseCase', () => {
    it('should create a new user with normalized email and default USER role', async () => {
      const user = await service.create(validCommand);

      expect(user.id).toBeDefined();
      expect(user.email).toBe('chef.viet@example.com');
      expect(user.username).toBe('chefviet');
      expect(user.role).toBe(UserRole.USER);
      expect(user.status).toBe(UserStatus.ACTIVE);
      expect(saveSpy).toHaveBeenCalledTimes(1);
    });

    it('should reject duplicate email or username', async () => {
      await service.create(validCommand);

      await expect(
        service.create({ ...validCommand, username: 'another_user' }),
      ).rejects.toThrow(UserAlreadyExistsException);

      await expect(
        service.create({ ...validCommand, email: 'other@example.com' }),
      ).rejects.toThrow(UserAlreadyExistsException);
    });
  });

  describe('IGetUserUseCase', () => {
    it('should find user by id, email, username, and list all', async () => {
      const created = await service.create(validCommand);

      expect((await service.getById(created.id)).id).toBe(created.id);
      expect((await service.getByEmail('CHEF.VIET@EXAMPLE.COM')).id).toBe(created.id);
      expect((await service.getByUsername('chefviet')).id).toBe(created.id);
      expect(await service.getAll()).toHaveLength(1);
    });

    it('should throw UserNotFoundException when user does not exist', async () => {
      await expect(service.getById('missing')).rejects.toThrow(UserNotFoundException);
      await expect(service.getByEmail('missing@example.com')).rejects.toThrow(
        UserNotFoundException,
      );
      await expect(service.getByUsername('missing')).rejects.toThrow(UserNotFoundException);
    });
  });

  describe('IUpdateUserUseCase', () => {
    it('should update profile, avatar, role, and password', async () => {
      const created = await service.create(validCommand);

      const updatedProfile = await service.updateProfile(created.id, {
        displayName: 'Bếp Trưởng Việt',
        bio: 'Chuyên món Việt 3 miền',
        phoneNumber: '0909123456',
      });
      expect(updatedProfile.displayName).toBe('Bếp Trưởng Việt');
      expect(updatedProfile.bio).toBe('Chuyên món Việt 3 miền');
      expect(updatedProfile.phoneNumber).toBe('0909123456');

      const updatedAvatar = await service.updateAvatar(
        created.id,
        'https://res.cloudinary.com/demo/image/upload/new-avatar.jpg',
      );
      expect(updatedAvatar.avatarUrl).toBe(
        'https://res.cloudinary.com/demo/image/upload/new-avatar.jpg',
      );

      const promoted = await service.changeRole(created.id, UserRole.ADMIN);
      expect(promoted.role).toBe(UserRole.ADMIN);

      const changedPass = await service.updatePassword(created.id, 'new_hashed_secret');
      expect(changedPass.passwordHash).toBe('new_hashed_secret');
    });
  });

  describe('IManageUserStatusUseCase', () => {
    it('should ban and unban a user', async () => {
      const created = await service.create(validCommand);

      const banned = await service.ban(created.id);
      expect(banned.status).toBe(UserStatus.BANNED);
      expect(banned.isActive()).toBe(false);

      const unbanned = await service.unban(created.id);
      expect(unbanned.status).toBe(UserStatus.ACTIVE);
      expect(unbanned.isActive()).toBe(true);
    });

    it('should soft delete and restore a user', async () => {
      const created = await service.create(validCommand);

      const deleted = await service.softDelete(created.id);
      expect(deleted.status).toBe(UserStatus.DELETED);
      expect(deleted.isDeleted()).toBe(true);

      await expect(service.getById(created.id)).rejects.toThrow(UserNotFoundException);

      const restored = await service.restore(created.id);
      expect(restored.status).toBe(UserStatus.ACTIVE);
      expect(restored.isDeleted()).toBe(false);
    });
  });
});
