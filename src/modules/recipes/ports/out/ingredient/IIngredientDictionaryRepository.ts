import { IngredientDictionaryItem } from '../../../domain/entities/ingredient/IngredientDictionaryItem.js';

export const INGREDIENT_DICTIONARY_REPOSITORY_PORT = Symbol(
  'INGREDIENT_DICTIONARY_REPOSITORY_PORT',
);

export interface IIngredientDictionaryRepository {
  save(item: IngredientDictionaryItem): Promise<IngredientDictionaryItem>;
  findById(id: string): Promise<IngredientDictionaryItem | null>;
  findBySlug(slug: string): Promise<IngredientDictionaryItem | null>;
  findAll(params?: { keyword?: string; category?: string; limit?: number }): Promise<
    IngredientDictionaryItem[]
  >;
  delete(id: string): Promise<boolean>;
}
