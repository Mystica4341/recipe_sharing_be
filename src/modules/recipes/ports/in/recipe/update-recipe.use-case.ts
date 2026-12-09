import { Recipe } from '../../../domain/entities/recipe/recipe.entity.js';
import { RecipeDifficulty } from '../../../domain/enums/recipe/recipe-difficulty.enum.js';
import {
  CreateRecipeIngredientInput,
  CreateRecipeStepInput,
} from './create-recipe.use-case.js';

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

export interface UpdateRecipeUseCase {
  update(id: string, command: UpdateRecipeCommand): Promise<Recipe>;
}
