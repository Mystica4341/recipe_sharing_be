import { IngredientDictionaryItem } from '../../../domain/entities/ingredient/IngredientDictionaryItem.js';

export const INGREDIENT_DICTIONARY_SERVICE_PORT = Symbol('INGREDIENT_DICTIONARY_SERVICE_PORT');

export interface CreateIngredientDictionaryCommand {
  name: string;
  category?: string | null;
  defaultUnit?: string;
}

export interface UpdateIngredientDictionaryCommand {
  name?: string;
  category?: string | null;
  defaultUnit?: string;
}

export interface IIngredientDictionaryService {
  create(command: CreateIngredientDictionaryCommand): Promise<IngredientDictionaryItem>;
  getAll(params?: { keyword?: string; category?: string; limit?: number }): Promise<
    IngredientDictionaryItem[]
  >;
  getById(id: string): Promise<IngredientDictionaryItem>;
  update(id: string, command: UpdateIngredientDictionaryCommand): Promise<IngredientDictionaryItem>;
  delete(id: string): Promise<void>;
}
