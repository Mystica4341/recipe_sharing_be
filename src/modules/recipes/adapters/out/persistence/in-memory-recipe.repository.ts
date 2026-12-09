import { Injectable } from '@nestjs/common';
import {
  RecipeRepositoryPort,
  RecipeSearchFilter,
  RecipeSearchResult,
} from '../../../ports/out/recipe-repository.port.js';
import { Recipe } from '../../../domain/entities/recipe/recipe.entity.js';

@Injectable()
export class InMemoryRecipeRepository implements RecipeRepositoryPort {
  private readonly recipes: Map<string, Recipe> = new Map();

  async save(recipe: Recipe): Promise<Recipe> {
    this.recipes.set(recipe.id, recipe);
    return recipe;
  }

  async findById(id: string, includeDeleted = false): Promise<Recipe | null> {
    const recipe = this.recipes.get(id);
    if (!recipe) {
      return null;
    }
    if (!includeDeleted && recipe.isDeleted()) {
      return null;
    }
    return recipe;
  }

  async findBySlug(slug: string, includeDeleted = false): Promise<Recipe | null> {
    for (const recipe of this.recipes.values()) {
      if (recipe.slug === slug && (includeDeleted || !recipe.isDeleted())) {
        return recipe;
      }
    }
    return null;
  }

  async findAll(includeDeleted = false): Promise<Recipe[]> {
    const all = Array.from(this.recipes.values());
    return includeDeleted ? all : all.filter((recipe) => !recipe.isDeleted());
  }

  async search(filter: RecipeSearchFilter): Promise<RecipeSearchResult> {
    let results = Array.from(this.recipes.values());

    if (!filter.includeDeleted) {
      results = results.filter((recipe) => !recipe.isDeleted());
    }

    if (filter.status !== undefined) {
      results = results.filter((recipe) => recipe.status === filter.status);
    }

    if (filter.difficulty !== undefined) {
      results = results.filter((recipe) => recipe.difficulty === filter.difficulty);
    }

    if (filter.region) {
      const targetRegion = filter.region.trim().toLowerCase();
      results = results.filter(
        (recipe) => recipe.region !== null && recipe.region.toLowerCase() === targetRegion,
      );
    }

    if (filter.category) {
      const targetCategory = filter.category.trim().toLowerCase();
      results = results.filter((recipe) =>
        recipe.categories.some((category) => category.toLowerCase() === targetCategory),
      );
    }

    if (filter.tag) {
      const targetTag = filter.tag.trim().toLowerCase();
      results = results.filter((recipe) =>
        recipe.tags.some((tag) => tag.toLowerCase() === targetTag),
      );
    }

    if (filter.minCookingTime !== undefined) {
      results = results.filter(
        (recipe) => recipe.cookingTimeMinutes >= (filter.minCookingTime ?? 0),
      );
    }

    if (filter.maxCookingTime !== undefined) {
      results = results.filter(
        (recipe) =>
          recipe.cookingTimeMinutes <= (filter.maxCookingTime ?? Number.POSITIVE_INFINITY),
      );
    }

    if (filter.keyword && filter.keyword.trim().length > 0) {
      const kw = filter.keyword.trim().toLowerCase();
      results = results.filter(
        (recipe) =>
          recipe.title.toLowerCase().includes(kw) ||
          recipe.description.toLowerCase().includes(kw) ||
          recipe.ingredients.some((ing) => ing.name.toLowerCase().includes(kw)) ||
          recipe.tags.some((tag) => tag.toLowerCase().includes(kw)),
      );
    }

    // Sorting
    switch (filter.sortBy) {
      case 'mostViewed':
        results.sort((a, b) => b.viewCount - a.viewCount);
        break;
      case 'cookingTime':
        results.sort((a, b) => a.cookingTimeMinutes - b.cookingTimeMinutes);
        break;
      case 'latest':
      default:
        results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        break;
    }

    const total = results.length;
    const offset = (filter.page - 1) * filter.limit;
    const items = results.slice(offset, offset + filter.limit);

    return { items, total };
  }

  async delete(id: string): Promise<boolean> {
    return this.recipes.delete(id);
  }
}
