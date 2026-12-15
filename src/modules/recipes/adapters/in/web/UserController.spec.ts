import { describe, it, expect, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { UserController } from './UserController.js';
import { UserService } from '../../../application/UserService.js';
import { FakeUserRepository } from '../../../../../../test/fakes/FakeRepositories.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { UserStatus } from '../../../domain/enums/user/UserStatus.js';
import { AuthenticatedUser } from '../../../../../shared/auth/AuthenticatedUser.js';

describe('UserController (Inbound Web Adapter)', () => {
  let controller: UserController;

  const adminUser: AuthenticatedUser = {
    id: 'admin-1',
    email: 'admin@example.com',
    username: 'admin',
    displayName: 'Admin',
    role: UserRole.ADMIN,
    status: UserStatus.ACTIVE,
  };

  const validDto = {
    email: 'chef.viet@example.com',
    username: 'chefviet',
    passwordHash: 'super_secret_hash',
    displayName: 'Chef Việt',
    avatarUrl: 'https://res.cloudinary.com/demo/image/upload/avatar.jpg',
    bio: 'Đam mê nấu ăn',
  };

  beforeEach(() => {
    const repository = new FakeUserRepository();
    const service = new UserService(repository);
    controller = new UserController(service);
  });

  it('should create a user and omit passwordHash from response DTO', async () => {
    const response = await controller.create(validDto);

    expect(response.id).toBeDefined();
    expect(response.email).toBe('chef.viet@example.com');
    expect(response.username).toBe('chefviet');
    expect(response.role).toBe(UserRole.USER);
    expect(response.status).toBe(UserStatus.ACTIVE);
    expect('passwordHash' in response).toBe(false);
  });

  it('should map domain exceptions to appropriate HTTP exceptions (400, 404, 409)', async () => {
    await expect(controller.create({ ...validDto, email: 'bad-email' })).rejects.toThrow(
      BadRequestException,
    );

    await controller.create(validDto);
    await expect(controller.create(validDto)).rejects.toThrow(ConflictException);

    await expect(controller.findOne('non-existent-id', adminUser)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should support profile update, role change, ban/unban, and soft delete/restore', async () => {
    const created = await controller.create(validDto);

    const updated = await controller.updateProfile(
      created.id,
      {
        displayName: 'Master Chef',
        bio: 'Bếp trưởng',
      },
      adminUser,
    );
    expect(updated.displayName).toBe('Master Chef');

    const promoted = await controller.changeRole(created.id, { role: UserRole.ADMIN });
    expect(promoted.role).toBe(UserRole.ADMIN);

    const banned = await controller.ban(created.id);
    expect(banned.status).toBe(UserStatus.BANNED);

    const unbanned = await controller.unban(created.id);
    expect(unbanned.status).toBe(UserStatus.ACTIVE);

    const deleted = await controller.softDelete(created.id);
    expect(deleted.status).toBe(UserStatus.DELETED);
    expect(deleted.deletedAt).not.toBeNull();

    expect(await controller.findAll()).toHaveLength(0);
    expect(await controller.findAll('true')).toHaveLength(1);

    const restored = await controller.restore(created.id);
    expect(restored.status).toBe(UserStatus.ACTIVE);
    expect(restored.deletedAt).toBeNull();
  });
});
