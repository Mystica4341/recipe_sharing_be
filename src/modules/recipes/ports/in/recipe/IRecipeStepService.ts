import { RecipeStep } from '../../../domain/entities/recipe/RecipeStep.js';

export interface AddRecipeStepCommand {
  stepNumber?: number;
  stepLabel?: string | null;
  instruction: string;
  imageUrl?: string | null;
}

export interface UpdateRecipeStepCommand {
  stepNumber?: number;
  stepLabel?: string | null;
  instruction?: string;
  imageUrl?: string | null;
}

export const RECIPE_STEP_SERVICE_PORT = Symbol('RECIPE_STEP_SERVICE_PORT');

export interface IRecipeStepService {
  getByRecipeId(recipeId: string): Promise<RecipeStep[]>;
  add(recipeId: string, command: AddRecipeStepCommand): Promise<RecipeStep>;
  update(recipeId: string, id: string, command: UpdateRecipeStepCommand): Promise<RecipeStep>;
  reorder(recipeId: string, orderedStepIds: string[]): Promise<RecipeStep[]>;
  delete(recipeId: string, id: string): Promise<void>;
}
