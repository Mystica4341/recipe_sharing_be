import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import { IUserRepository } from '../../../ports/out/user/IUserRepository.js';
import { User } from '../../../domain/entities/user/User.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { UserStatus } from '../../../domain/enums/user/UserStatus.js';
import type { User as PrismaUser } from '../../../../../generated/prisma/client.js';

@Injectable()
export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(user: User): Promise<User> {
    const data = {
      email: user.email,
      username: user.username,
      passwordHash: user.passwordHash,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      phoneNumber: user.phoneNumber,
      role: user.role,
      status: user.status,
      deletedAt: user.deletedAt,
    };

    const record = await this.prisma.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        ...data,
        createdAt: user.createdAt,
      },
      update: data,
    });

    return this.toDomain(record);
  }

  async findById(id: string, includeDeleted = false): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { id } });
    if (!record) return null;
    if (!includeDeleted && (record.status === 'DELETED' || record.deletedAt !== null)) {
      return null;
    }
    return this.toDomain(record);
  }

  async findByEmail(email: string, includeDeleted = false): Promise<User | null> {
    const record = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
    if (!record) return null;
    if (!includeDeleted && (record.status === 'DELETED' || record.deletedAt !== null)) {
      return null;
    }
    return this.toDomain(record);
  }

  async findByUsername(username: string, includeDeleted = false): Promise<User | null> {
    const record = await this.prisma.user.findUnique({
      where: { username: username.trim() },
    });
    if (!record) return null;
    if (!includeDeleted && (record.status === 'DELETED' || record.deletedAt !== null)) {
      return null;
    }
    return this.toDomain(record);
  }

  async findAll(includeDeleted = false): Promise<User[]> {
    const records = await this.prisma.user.findMany({
      where: includeDeleted
        ? undefined
        : { status: { not: 'DELETED' }, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.prisma.user.updateMany({
      where: { id, status: { not: 'DELETED' } },
      data: { status: 'DELETED', deletedAt: new Date() },
    });
    return result.count > 0;
  }

  async restore(id: string): Promise<boolean> {
    const result = await this.prisma.user.updateMany({
      where: { id, status: 'DELETED' },
      data: { status: 'ACTIVE', deletedAt: null },
    });
    return result.count > 0;
  }

  private toDomain(record: PrismaUser): User {
    return new User({
      id: record.id,
      email: record.email,
      username: record.username,
      passwordHash: record.passwordHash,
      displayName: record.displayName,
      avatarUrl: record.avatarUrl,
      bio: record.bio,
      phoneNumber: record.phoneNumber,
      role: record.role as UserRole,
      status: record.status as UserStatus,
      deletedAt: record.deletedAt,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
