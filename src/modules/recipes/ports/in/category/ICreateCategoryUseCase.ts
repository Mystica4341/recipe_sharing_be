import { Category } from '../../../domain/entities/category/Category.js';

export interface CreateCategoryCommand {
  name: string;
  slug?: string;
  description?: string | null;
}

export const CREATE_CATEGORY_USE_CASE = Symbol('CREATE_CATEGORY_USE_CASE');

export interface ICreateCategoryUseCase {
  create(command: CreateCategoryCommand): Promise<Category>;
}
