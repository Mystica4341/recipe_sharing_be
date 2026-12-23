import { Recipe } from '../../../domain/entities/recipe/Recipe.js';
import { RecipeDifficulty } from '../../../domain/enums/recipe/RecipeDifficulty.js';
import { RecipeStatus } from '../../../domain/enums/recipe/RecipeStatus.js';

export type RecipeSortBy = 'latest' | 'mostViewed' | 'cookingTime';

export interface GetRecipeOptions {
  includeDeleted?: boolean;
  onlyPublished?: boolean;
  incrementView?: boolean;
}

export interface SearchRecipesQuery {
  keyword?: string;
  category?: string;
  tag?: string;
  authorId?: string;
  difficulty?: RecipeDifficulty;
  region?: string;
  minCookingTime?: number;
  maxCookingTime?: number;
  status?: RecipeStatus;
  includeDeleted?: boolean;
  sortBy?: RecipeSortBy;
  page?: number;
  limit?: number;
}

export interface PaginatedRecipesResult {
  items: Recipe[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const GET_RECIPE_USE_CASE = Symbol('GET_RECIPE_USE_CASE');

export interface IGetRecipeUseCase {
  getById(id: string, options?: GetRecipeOptions): Promise<Recipe>;
  getBySlug(slug: string, options?: GetRecipeOptions): Promise<Recipe>;
  getAll(includeDeleted?: boolean): Promise<Recipe[]>;
  search(query?: SearchRecipesQuery): Promise<PaginatedRecipesResult>;
  getTopViewed(limit?: number): Promise<Recipe[]>;
}
