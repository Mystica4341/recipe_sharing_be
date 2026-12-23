import { RecipeIngredient } from '../../../domain/entities/recipe/RecipeIngredient.js';

export interface AddRecipeIngredientCommand {
  name: string;
  amount: number | string;
  unit: string;
}

export interface UpdateRecipeIngredientCommand {
  name?: string;
  amount?: number | string;
  unit?: string;
}

export const RECIPE_INGREDIENT_SERVICE_PORT = Symbol('RECIPE_INGREDIENT_SERVICE_PORT');

export interface IRecipeIngredientService {
  getByRecipeId(recipeId: string): Promise<RecipeIngredient[]>;
  add(recipeId: string, command: AddRecipeIngredientCommand): Promise<RecipeIngredient>;
  update(
    recipeId: string,
    id: string,
    command: UpdateRecipeIngredientCommand,
  ): Promise<RecipeIngredient>;
  delete(recipeId: string, id: string): Promise<void>;
}
