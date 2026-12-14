export const DELETE_CATEGORY_USE_CASE = Symbol('DELETE_CATEGORY_USE_CASE');

export interface IDeleteCategoryUseCase {
  delete(id: string): Promise<void>;
}
