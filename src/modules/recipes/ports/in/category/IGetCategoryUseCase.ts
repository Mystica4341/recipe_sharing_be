import { Category } from '../../../domain/entities/category/Category.js';

export const GET_CATEGORY_USE_CASE = Symbol('GET_CATEGORY_USE_CASE');

export interface IGetCategoryUseCase {
  getById(id: string): Promise<Category>;
  getBySlug(slug: string): Promise<Category>;
  getAll(): Promise<Category[]>;
}
