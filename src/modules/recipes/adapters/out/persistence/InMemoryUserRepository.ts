import { Injectable } from '@nestjs/common';
import { IUserRepository } from '../../../ports/out/user/IUserRepository.js';
import { User } from '../../../domain/entities/user/User.js';

@Injectable()
export class InMemoryUserRepository implements IUserRepository {
  private readonly users: Map<string, User> = new Map();

  async save(user: User): Promise<User> {
    this.users.set(user.id, user);
    return user;
  }

  async findById(id: string, includeDeleted = false): Promise<User | null> {
    const user = this.users.get(id);
    if (!user) {
      return null;
    }
    if (!includeDeleted && user.isDeleted()) {
      return null;
    }
    return user;
  }

  async findByEmail(email: string, includeDeleted = false): Promise<User | null> {
    const normalizedEmail = email.toLowerCase().trim();
    for (const user of this.users.values()) {
      if (user.email === normalizedEmail && (includeDeleted || !user.isDeleted())) {
        return user;
      }
    }
    return null;
  }

  async findByUsername(username: string, includeDeleted = false): Promise<User | null> {
    const normalizedUsername = username.trim();
    for (const user of this.users.values()) {
      if (user.username === normalizedUsername && (includeDeleted || !user.isDeleted())) {
        return user;
      }
    }
    return null;
  }

  async findAll(includeDeleted = false): Promise<User[]> {
    const all = Array.from(this.users.values());
    return includeDeleted ? all : all.filter((user) => !user.isDeleted());
  }

  async softDelete(id: string): Promise<boolean> {
    const user = this.users.get(id);
    if (!user || user.isDeleted()) {
      return false;
    }
    user.softDelete();
    this.users.set(user.id, user);
    return true;
  }

  async restore(id: string): Promise<boolean> {
    const user = this.users.get(id);
    if (!user || !user.isDeleted()) {
      return false;
    }
    user.restore();
    this.users.set(user.id, user);
    return true;
  }
}
