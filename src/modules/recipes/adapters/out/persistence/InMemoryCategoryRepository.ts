import { Injectable } from '@nestjs/common';
import { ICategoryRepository } from '../../../ports/out/category/ICategoryRepository.js';
import { Category } from '../../../domain/entities/category/Category.js';

@Injectable()
export class InMemoryCategoryRepository implements ICategoryRepository {
  private readonly categories: Map<string, Category> = new Map();

  async save(category: Category): Promise<Category> {
    this.categories.set(category.id, category);
    return category;
  }

  async findById(id: string): Promise<Category | null> {
    return this.categories.get(id) ?? null;
  }

  async findBySlug(slug: string): Promise<Category | null> {
    const normalized = slug.trim().toLowerCase();
    for (const category of this.categories.values()) {
      if (category.slug === normalized) {
        return category;
      }
    }
    return null;
  }

  async findByName(name: string): Promise<Category | null> {
    const normalized = name.trim().toLowerCase();
    for (const category of this.categories.values()) {
      if (category.name.toLowerCase() === normalized) {
        return category;
      }
    }
    return null;
  }

  async findAll(): Promise<Category[]> {
    return Array.from(this.categories.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  async delete(id: string): Promise<boolean> {
    return this.categories.delete(id);
  }
}
