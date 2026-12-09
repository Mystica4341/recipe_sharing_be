import { Recipe } from '../../../domain/entities/recipe/Recipe.js';
import { RecipeDifficulty } from '../../../domain/enums/recipe/RecipeDifficulty.js';
import {
  CreateRecipeIngredientInput,
  CreateRecipeStepInput,
} from './ICreateRecipeUseCase.js';

export interface UpdateRecipeCommand {
  title?: string;
  slug?: string;
  description?: string;
  thumbnailUrl?: string | null;
  videoUrl?: string | null;
  cookingTimeMinutes?: number;
  difficulty?: RecipeDifficulty;
  servings?: number;
  region?: string | null;
  categories?: string[];
  tags?: string[];
  ingredients?: CreateRecipeIngredientInput[];
  steps?: CreateRecipeStepInput[];
}

export const UPDATE_RECIPE_USE_CASE = Symbol('UPDATE_RECIPE_USE_CASE');

export interface IUpdateRecipeUseCase {
  update(id: string, command: UpdateRecipeCommand): Promise<Recipe>;
}
