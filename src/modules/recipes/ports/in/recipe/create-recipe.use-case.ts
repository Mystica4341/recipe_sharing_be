import { Recipe } from '../../../domain/entities/recipe/recipe.entity.js';
import { RecipeDifficulty } from '../../../domain/enums/recipe/recipe-difficulty.enum.js';

export interface CreateRecipeIngredientInput {
  name: string;
  amount: number;
  unit: string;
}

export interface CreateRecipeStepInput {
  stepNumber: number;
  instruction: string;
  imageUrl?: string | null;
}

export interface CreateRecipeCommand {
  title: string;
  slug?: string;
  description: string;
  thumbnailUrl?: string | null;
  videoUrl?: string | null;
  cookingTimeMinutes: number;
  difficulty?: RecipeDifficulty;
  servings: number;
  region?: string | null;
  categories?: string[];
  tags?: string[];
  ingredients: CreateRecipeIngredientInput[];
  steps: CreateRecipeStepInput[];
  authorId: string;
}

export const CREATE_RECIPE_USE_CASE = Symbol('CREATE_RECIPE_USE_CASE');

export interface CreateRecipeUseCase {
  create(command: CreateRecipeCommand): Promise<Recipe>;
}
