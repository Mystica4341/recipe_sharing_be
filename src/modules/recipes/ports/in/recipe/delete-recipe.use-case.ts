import { Recipe } from '../../../domain/entities/recipe/recipe.entity.js';

export const DELETE_RECIPE_USE_CASE = Symbol('DELETE_RECIPE_USE_CASE');

export interface DeleteRecipeUseCase {
  softDelete(id: string): Promise<Recipe>;
  restore(id: string): Promise<Recipe>;
}
