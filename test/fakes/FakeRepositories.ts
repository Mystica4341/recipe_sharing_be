import {
  IRecipeRepository,
  RecipeSearchFilter,
  RecipeSearchResult,
} from '../../src/modules/recipes/ports/out/recipe/IRecipeRepository.js';
import { IUserRepository } from '../../src/modules/recipes/ports/out/user/IUserRepository.js';
import { ICategoryRepository } from '../../src/modules/recipes/ports/out/category/ICategoryRepository.js';
import { IBookmarkRepository } from '../../src/modules/recipes/ports/out/bookmark/IBookmarkRepository.js';
import {
  IReviewRepository,
  ReviewRatingSummary,
} from '../../src/modules/recipes/ports/out/review/IReviewRepository.js';
import { INotificationRepository } from '../../src/modules/recipes/ports/out/notification/INotificationRepository.js';
import { Recipe } from '../../src/modules/recipes/domain/entities/recipe/Recipe.js';
import { User } from '../../src/modules/recipes/domain/entities/user/User.js';
import { Category } from '../../src/modules/recipes/domain/entities/category/Category.js';
import { Bookmark } from '../../src/modules/recipes/domain/entities/bookmark/Bookmark.js';
import { Review } from '../../src/modules/recipes/domain/entities/review/Review.js';
import { Notification } from '../../src/modules/recipes/domain/entities/notification/Notification.js';

export class FakeRecipeRepository implements IRecipeRepository {
  private readonly store = new Map<string, Recipe>();

  async save(recipe: Recipe): Promise<Recipe> {
    this.store.set(recipe.id, recipe);
    return recipe;
  }

  async findById(id: string, includeDeleted = false): Promise<Recipe | null> {
    const item = this.store.get(id);
    if (!item || (!includeDeleted && item.isDeleted())) return null;
    return item;
  }

  async findBySlug(slug: string, includeDeleted = false): Promise<Recipe | null> {
    for (const item of this.store.values()) {
      if (item.slug === slug && (includeDeleted || !item.isDeleted())) return item;
    }
    return null;
  }

  async findAll(includeDeleted = false): Promise<Recipe[]> {
    const all = Array.from(this.store.values());
    return includeDeleted ? all : all.filter((r) => !r.isDeleted());
  }

  async search(filter: RecipeSearchFilter): Promise<RecipeSearchResult> {
    let results = Array.from(this.store.values());
    if (!filter.includeDeleted) results = results.filter((r) => !r.isDeleted());
    if (filter.status !== undefined) results = results.filter((r) => r.status === filter.status);
    if (filter.difficulty !== undefined) {
      results = results.filter((r) => r.difficulty === filter.difficulty);
    }
    if (filter.region) {
      const target = filter.region.trim().toLowerCase();
      results = results.filter((r) => r.region !== null && r.region.toLowerCase() === target);
    }
    if (filter.category) {
      const target = filter.category.trim().toLowerCase();
      results = results.filter((r) => r.categories.some((c) => c.toLowerCase() === target));
    }
    if (filter.tag) {
      const target = filter.tag.trim().toLowerCase();
      results = results.filter((r) => r.tags.some((t) => t.toLowerCase() === target));
    }
    if (filter.minCookingTime !== undefined) {
      results = results.filter((r) => r.cookingTimeMinutes >= (filter.minCookingTime ?? 0));
    }
    if (filter.maxCookingTime !== undefined) {
      results = results.filter(
        (r) => r.cookingTimeMinutes <= (filter.maxCookingTime ?? Number.POSITIVE_INFINITY),
      );
    }
    if (filter.keyword && filter.keyword.trim().length > 0) {
      const kw = filter.keyword.trim().toLowerCase();
      results = results.filter(
        (r) =>
          r.title.toLowerCase().includes(kw) ||
          r.description.toLowerCase().includes(kw) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(kw)) ||
          r.tags.some((t) => t.toLowerCase().includes(kw)),
      );
    }
    switch (filter.sortBy) {
      case 'mostViewed':
        results.sort((a, b) => b.viewCount - a.viewCount);
        break;
      case 'cookingTime':
        results.sort((a, b) => a.cookingTimeMinutes - b.cookingTimeMinutes);
        break;
      default:
        results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        break;
    }
    const total = results.length;
    const offset = (filter.page - 1) * filter.limit;
    return { items: results.slice(offset, offset + filter.limit), total };
  }

  async delete(id: string): Promise<boolean> {
    return this.store.delete(id);
  }
}

export class FakeUserRepository implements IUserRepository {
  private readonly store = new Map<string, User>();

  async save(user: User): Promise<User> {
    this.store.set(user.id, user);
    return user;
  }

  async findById(id: string, includeDeleted = false): Promise<User | null> {
    const item = this.store.get(id);
    if (!item || (!includeDeleted && item.isDeleted())) return null;
    return item;
  }

  async findByEmail(email: string, includeDeleted = false): Promise<User | null> {
    const target = email.toLowerCase().trim();
    for (const item of this.store.values()) {
      if (item.email === target && (includeDeleted || !item.isDeleted())) return item;
    }
    return null;
  }

  async findByUsername(username: string, includeDeleted = false): Promise<User | null> {
    const target = username.trim();
    for (const item of this.store.values()) {
      if (item.username === target && (includeDeleted || !item.isDeleted())) return item;
    }
    return null;
  }

  async findAll(includeDeleted = false): Promise<User[]> {
    const all = Array.from(this.store.values());
    return includeDeleted ? all : all.filter((u) => !u.isDeleted());
  }

  async softDelete(id: string): Promise<boolean> {
    const item = this.store.get(id);
    if (!item || item.isDeleted()) return false;
    item.softDelete();
    return true;
  }

  async restore(id: string): Promise<boolean> {
    const item = this.store.get(id);
    if (!item || !item.isDeleted()) return false;
    item.restore();
    return true;
  }
}

export class FakeCategoryRepository implements ICategoryRepository {
  private readonly store = new Map<string, Category>();

  async save(category: Category): Promise<Category> {
    this.store.set(category.id, category);
    return category;
  }

  async findById(id: string): Promise<Category | null> {
    return this.store.get(id) ?? null;
  }

  async findBySlug(slug: string): Promise<Category | null> {
    const target = slug.trim().toLowerCase();
    for (const item of this.store.values()) {
      if (item.slug === target) return item;
    }
    return null;
  }

  async findByName(name: string): Promise<Category | null> {
    const target = name.trim().toLowerCase();
    for (const item of this.store.values()) {
      if (item.name.toLowerCase() === target) return item;
    }
    return null;
  }

  async findAll(): Promise<Category[]> {
    return Array.from(this.store.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  async delete(id: string): Promise<boolean> {
    return this.store.delete(id);
  }
}

export class FakeBookmarkRepository implements IBookmarkRepository {
  private readonly store = new Map<string, Bookmark>();

  async save(bookmark: Bookmark): Promise<Bookmark> {
    this.store.set(bookmark.id, bookmark);
    return bookmark;
  }

  async findById(id: string): Promise<Bookmark | null> {
    return this.store.get(id) ?? null;
  }

  async findByUserAndRecipe(userId: string, recipeId: string): Promise<Bookmark | null> {
    for (const item of this.store.values()) {
      if (item.userId === userId.trim() && item.recipeId === recipeId.trim()) return item;
    }
    return null;
  }

  async findByUserId(userId: string): Promise<Bookmark[]> {
    return Array.from(this.store.values())
      .filter((b) => b.userId === userId.trim())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async countByRecipeId(recipeId: string): Promise<number> {
    return Array.from(this.store.values()).filter((b) => b.recipeId === recipeId.trim()).length;
  }

  async delete(id: string): Promise<boolean> {
    return this.store.delete(id);
  }

  async deleteByUserAndRecipe(userId: string, recipeId: string): Promise<boolean> {
    const existing = await this.findByUserAndRecipe(userId, recipeId);
    if (!existing) return false;
    return this.store.delete(existing.id);
  }
}

export class FakeReviewRepository implements IReviewRepository {
  private readonly store = new Map<string, Review>();

  async save(review: Review): Promise<Review> {
    this.store.set(review.id, review);
    return review;
  }

  async findById(id: string, includeDeleted = false): Promise<Review | null> {
    const item = this.store.get(id);
    if (!item || (!includeDeleted && item.isDeleted())) return null;
    return item;
  }

  async findByUserAndRecipe(
    userId: string,
    recipeId: string,
    includeDeleted = false,
  ): Promise<Review | null> {
    for (const item of this.store.values()) {
      if (
        item.userId === userId.trim() &&
        item.recipeId === recipeId.trim() &&
        (includeDeleted || !item.isDeleted())
      ) {
        return item;
      }
    }
    return null;
  }

  async findByRecipeId(recipeId: string, includeHidden = false): Promise<Review[]> {
    return Array.from(this.store.values())
      .filter((r) => {
        if (r.recipeId !== recipeId.trim() || r.isDeleted()) return false;
        return includeHidden ? true : r.isVisible();
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async findByUserId(userId: string, includeDeleted = false): Promise<Review[]> {
    return Array.from(this.store.values())
      .filter((r) => r.userId === userId.trim() && (includeDeleted || !r.isDeleted()))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getRatingSummaryByRecipeId(recipeId: string): Promise<ReviewRatingSummary> {
    const visible = await this.findByRecipeId(recipeId, false);
    if (visible.length === 0) return { averageRating: 0, totalReviews: 0 };
    const sum = visible.reduce((acc, r) => acc + r.rating, 0);
    return {
      averageRating: Math.round((sum / visible.length) * 100) / 100,
      totalReviews: visible.length,
    };
  }

  async softDelete(id: string): Promise<boolean> {
    const item = this.store.get(id);
    if (!item || item.isDeleted()) return false;
    item.softDelete();
    return true;
  }

  async delete(id: string): Promise<boolean> {
    return this.store.delete(id);
  }
}

export class FakeNotificationRepository implements INotificationRepository {
  private readonly store = new Map<string, Notification>();

  async save(notification: Notification): Promise<Notification> {
    this.store.set(notification.id, notification);
    return notification;
  }

  async saveMany(notifications: Notification[]): Promise<Notification[]> {
    for (const item of notifications) this.store.set(item.id, item);
    return notifications;
  }

  async findById(id: string): Promise<Notification | null> {
    return this.store.get(id) ?? null;
  }

  async findByUserId(userId: string, onlyUnread = false): Promise<Notification[]> {
    return Array.from(this.store.values())
      .filter((n) => n.userId === userId.trim() && (!onlyUnread || !n.isRead))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async countUnreadByUserId(userId: string): Promise<number> {
    return Array.from(this.store.values()).filter((n) => n.userId === userId.trim() && !n.isRead)
      .length;
  }

  async markAllAsReadByUserId(userId: string): Promise<number> {
    let count = 0;
    for (const item of this.store.values()) {
      if (item.userId === userId.trim() && !item.isRead) {
        item.markAsRead();
        count += 1;
      }
    }
    return count;
  }

  async delete(id: string): Promise<boolean> {
    return this.store.delete(id);
  }
}
