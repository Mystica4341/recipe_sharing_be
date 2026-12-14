import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import { IBookmarkRepository } from '../../../ports/out/bookmark/IBookmarkRepository.js';
import { Bookmark } from '../../../domain/entities/bookmark/Bookmark.js';
import type { Bookmark as PrismaBookmark } from '../../../../../generated/prisma/client.js';

@Injectable()
export class PrismaBookmarkRepository implements IBookmarkRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(bookmark: Bookmark): Promise<Bookmark> {
    const record = await this.prisma.bookmark.upsert({
      where: { id: bookmark.id },
      create: {
        id: bookmark.id,
        userId: bookmark.userId,
        recipeId: bookmark.recipeId,
        note: bookmark.note,
        createdAt: bookmark.createdAt,
      },
      update: {
        note: bookmark.note,
      },
    });
    return this.toDomain(record);
  }

  async findById(id: string): Promise<Bookmark | null> {
    const record = await this.prisma.bookmark.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findByUserAndRecipe(userId: string, recipeId: string): Promise<Bookmark | null> {
    const record = await this.prisma.bookmark.findUnique({
      where: {
        userId_recipeId: {
          userId: userId.trim(),
          recipeId: recipeId.trim(),
        },
      },
    });
    return record ? this.toDomain(record) : null;
  }

  async findByUserId(userId: string): Promise<Bookmark[]> {
    const records = await this.prisma.bookmark.findMany({
      where: { userId: userId.trim() },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async countByRecipeId(recipeId: string): Promise<number> {
    return await this.prisma.bookmark.count({
      where: { recipeId: recipeId.trim() },
    });
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.prisma.bookmark.deleteMany({ where: { id } });
    return result.count > 0;
  }

  async deleteByUserAndRecipe(userId: string, recipeId: string): Promise<boolean> {
    const result = await this.prisma.bookmark.deleteMany({
      where: {
        userId: userId.trim(),
        recipeId: recipeId.trim(),
      },
    });
    return result.count > 0;
  }

  private toDomain(record: PrismaBookmark): Bookmark {
    return new Bookmark({
      id: record.id,
      userId: record.userId,
      recipeId: record.recipeId,
      note: record.note,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
