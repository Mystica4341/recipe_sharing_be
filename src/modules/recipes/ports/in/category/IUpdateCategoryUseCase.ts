import { Category } from '../../../domain/entities/category/Category.js';

export interface UpdateCategoryCommand {
  name?: string;
  slug?: string;
  description?: string | null;
}

export const UPDATE_CATEGORY_USE_CASE = Symbol('UPDATE_CATEGORY_USE_CASE');

export interface IUpdateCategoryUseCase {
  update(id: string, command: UpdateCategoryCommand): Promise<Category>;
}
