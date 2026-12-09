import { Recipe } from '../../../domain/entities/recipe/recipe.entity.js';

export const CHANGE_RECIPE_STATUS_USE_CASE = Symbol('CHANGE_RECIPE_STATUS_USE_CASE');

export interface ChangeRecipeStatusUseCase {
  publish(id: string): Promise<Recipe>;
  hide(id: string): Promise<Recipe>;
  moveToDraft(id: string): Promise<Recipe>;
}
