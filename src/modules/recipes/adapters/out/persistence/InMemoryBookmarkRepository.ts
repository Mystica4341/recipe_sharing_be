import { Injectable } from '@nestjs/common';
import { IBookmarkRepository } from '../../../ports/out/bookmark/IBookmarkRepository.js';
import { Bookmark } from '../../../domain/entities/bookmark/Bookmark.js';

@Injectable()
export class InMemoryBookmarkRepository implements IBookmarkRepository {
  private readonly bookmarks: Map<string, Bookmark> = new Map();

  async save(bookmark: Bookmark): Promise<Bookmark> {
    this.bookmarks.set(bookmark.id, bookmark);
    return bookmark;
  }

  async findById(id: string): Promise<Bookmark | null> {
    return this.bookmarks.get(id) ?? null;
  }

  async findByUserAndRecipe(userId: string, recipeId: string): Promise<Bookmark | null> {
    const normalizedUserId = userId.trim();
    const normalizedRecipeId = recipeId.trim();

    for (const bookmark of this.bookmarks.values()) {
      if (bookmark.userId === normalizedUserId && bookmark.recipeId === normalizedRecipeId) {
        return bookmark;
      }
    }
    return null;
  }

  async findByUserId(userId: string): Promise<Bookmark[]> {
    const normalizedUserId = userId.trim();
    return Array.from(this.bookmarks.values())
      .filter((bookmark) => bookmark.userId === normalizedUserId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async countByRecipeId(recipeId: string): Promise<number> {
    const normalizedRecipeId = recipeId.trim();
    let count = 0;
    for (const bookmark of this.bookmarks.values()) {
      if (bookmark.recipeId === normalizedRecipeId) {
        count += 1;
      }
    }
    return count;
  }

  async delete(id: string): Promise<boolean> {
    return this.bookmarks.delete(id);
  }

  async deleteByUserAndRecipe(userId: string, recipeId: string): Promise<boolean> {
    const existing = await this.findByUserAndRecipe(userId, recipeId);
    if (!existing) {
      return false;
    }
    return this.bookmarks.delete(existing.id);
  }
}
