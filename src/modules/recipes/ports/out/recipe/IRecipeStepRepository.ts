import { RecipeStep } from '../../../domain/entities/recipe/RecipeStep.js';

export const RECIPE_STEP_REPOSITORY_PORT = Symbol('RECIPE_STEP_REPOSITORY_PORT');

export interface IRecipeStepRepository {
  save(recipeId: string, step: RecipeStep): Promise<RecipeStep>;
  findById(id: string): Promise<RecipeStep | null>;
  findByRecipeId(recipeId: string): Promise<RecipeStep[]>;
  findByRecipeAndStepNumber(recipeId: string, stepNumber: number): Promise<RecipeStep | null>;
  getMaxStepNumber(recipeId: string): Promise<number>;
  reorder(recipeId: string, orderedStepIds: string[]): Promise<RecipeStep[]>;
  delete(id: string): Promise<boolean>;
}
