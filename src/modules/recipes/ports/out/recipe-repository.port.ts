import { Recipe } from '../../domain/entities/recipe/recipe.entity.js';

export const RECIPE_REPOSITORY_PORT = Symbol('RECIPE_REPOSITORY_PORT');

export interface RecipeRepositoryPort {
  save(recipe: Recipe): Promise<Recipe>;
  findById(id: string, includeDeleted?: boolean): Promise<Recipe | null>;
  findBySlug(slug: string, includeDeleted?: boolean): Promise<Recipe | null>;
  findAll(includeDeleted?: boolean): Promise<Recipe[]>;
  delete(id: string): Promise<boolean>;
}
