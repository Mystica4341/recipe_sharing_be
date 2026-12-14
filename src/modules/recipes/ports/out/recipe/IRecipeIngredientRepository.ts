import { RecipeIngredient } from '../../../domain/entities/recipe/RecipeIngredient.js';

export const RECIPE_INGREDIENT_REPOSITORY_PORT = Symbol('RECIPE_INGREDIENT_REPOSITORY_PORT');

export interface IRecipeIngredientRepository {
  save(recipeId: string, ingredient: RecipeIngredient): Promise<RecipeIngredient>;
  findById(id: string): Promise<RecipeIngredient | null>;
  findByRecipeId(recipeId: string): Promise<RecipeIngredient[]>;
  delete(id: string): Promise<boolean>;
}
