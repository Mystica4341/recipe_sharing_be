import { Recipe } from '../../../domain/entities/recipe/Recipe.js';

export const DELETE_RECIPE_USE_CASE = Symbol('DELETE_RECIPE_USE_CASE');

export interface IDeleteRecipeUseCase {
  softDelete(id: string): Promise<Recipe>;
  restore(id: string): Promise<Recipe>;
}
