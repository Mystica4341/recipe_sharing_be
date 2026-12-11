import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryUserRepository } from './InMemoryUserRepository.js';
import { User } from '../../../domain/entities/user/User.js';

describe('InMemoryUserRepository (Outbound Adapter)', () => {
  let repository: InMemoryUserRepository;

  const createSampleUser = () =>
    new User({
      email: 'chef.viet@example.com',
      username: 'chefviet',
      passwordHash: 'hashed_123',
      displayName: 'Chef Việt',
    });

  beforeEach(() => {
    repository = new InMemoryUserRepository();
  });

  it('should save and retrieve user by id, email, and username', async () => {
    const user = createSampleUser();
    await repository.save(user);

    expect(await repository.findById(user.id)).toEqual(user);
    expect(await repository.findByEmail('CHEF.VIET@EXAMPLE.COM')).toEqual(user);
    expect(await repository.findByUsername('chefviet')).toEqual(user);
    expect(await repository.findAll()).toHaveLength(1);
  });

  it('should hide soft-deleted users by default and include them when includeDeleted is true', async () => {
    const user = createSampleUser();
    await repository.save(user);

    expect(await repository.softDelete(user.id)).toBe(true);
    expect(await repository.softDelete(user.id)).toBe(false);

    expect(await repository.findById(user.id)).toBeNull();
    expect(await repository.findByEmail(user.email)).toBeNull();
    expect(await repository.findByUsername(user.username)).toBeNull();
    expect(await repository.findAll()).toHaveLength(0);

    expect(await repository.findById(user.id, true)).toEqual(user);
    expect(await repository.findByEmail(user.email, true)).toEqual(user);
    expect(await repository.findByUsername(user.username, true)).toEqual(user);
    expect(await repository.findAll(true)).toHaveLength(1);

    expect(await repository.restore(user.id)).toBe(true);
    expect(await repository.restore(user.id)).toBe(false);
    expect(await repository.findById(user.id)).toEqual(user);
  });
});
