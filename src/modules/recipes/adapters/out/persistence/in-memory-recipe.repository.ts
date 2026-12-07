import { Injectable } from '@nestjs/common';
import { RecipeRepositoryPort } from '../../../ports/out/recipe-repository.port.js';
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

  async delete(id: string): Promise<boolean> {
    return this.recipes.delete(id);
  }
}
