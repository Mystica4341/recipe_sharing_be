import { Recipe } from '../../../domain/entities/recipe/Recipe.js';
import { RecipeDifficulty } from '../../../domain/enums/recipe/RecipeDifficulty.js';
import { RecipeStatus } from '../../../domain/enums/recipe/RecipeStatus.js';
import { RecipeSortBy } from '../../in/recipe/IGetRecipeUseCase.js';

export const RECIPE_REPOSITORY_PORT = Symbol('RECIPE_REPOSITORY_PORT');

export interface RecipeSearchFilter {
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
  page: number;
  limit: number;
}

export interface RecipeSearchResult {
  items: Recipe[];
  total: number;
}

export interface IRecipeRepository {
  save(recipe: Recipe): Promise<Recipe>;
  findById(id: string, includeDeleted?: boolean): Promise<Recipe | null>;
  findBySlug(slug: string, includeDeleted?: boolean): Promise<Recipe | null>;
  findAll(includeDeleted?: boolean): Promise<Recipe[]>;
  search(filter: RecipeSearchFilter): Promise<RecipeSearchResult>;
  delete(id: string): Promise<boolean>;
}
