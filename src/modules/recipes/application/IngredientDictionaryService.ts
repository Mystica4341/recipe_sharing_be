import { Inject, Injectable } from '@nestjs/common';
import { IngredientDictionaryItem } from '../domain/entities/ingredient/IngredientDictionaryItem.js';
import { IngredientDictionaryAlreadyExistsException } from '../domain/exceptions/ingredient/IngredientDictionaryAlreadyExistsException.js';
import { IngredientDictionaryNotFoundException } from '../domain/exceptions/ingredient/IngredientDictionaryNotFoundException.js';
import {
  type CreateIngredientDictionaryCommand,
  type IIngredientDictionaryService,
  type UpdateIngredientDictionaryCommand,
} from '../ports/in/ingredient/IIngredientDictionaryService.js';
import {
  INGREDIENT_DICTIONARY_REPOSITORY_PORT,
  type IIngredientDictionaryRepository,
} from '../ports/out/ingredient/IIngredientDictionaryRepository.js';

@Injectable()
export class IngredientDictionaryService implements IIngredientDictionaryService {
  constructor(
    @Inject(INGREDIENT_DICTIONARY_REPOSITORY_PORT)
    private readonly repository: IIngredientDictionaryRepository,
  ) {}

  async create(command: CreateIngredientDictionaryCommand): Promise<IngredientDictionaryItem> {
    const item = new IngredientDictionaryItem({
      name: command.name,
      category: command.category,
      defaultUnit: command.defaultUnit,
    });

    const existing = await this.repository.findBySlug(item.slug);
    if (existing) {
      throw new IngredientDictionaryAlreadyExistsException(item.name);
    }

    return await this.repository.save(item);
  }

  async getAll(params?: { keyword?: string; category?: string; limit?: number }): Promise<
    IngredientDictionaryItem[]
  > {
    return await this.repository.findAll(params);
  }

  async getById(id: string): Promise<IngredientDictionaryItem> {
    const item = await this.repository.findById(id);
    if (!item) {
      throw new IngredientDictionaryNotFoundException(id);
    }
    return item;
  }

  async update(
    id: string,
    command: UpdateIngredientDictionaryCommand,
  ): Promise<IngredientDictionaryItem> {
    const item = await this.getById(id);
    const previousSlug = item.slug;

    item.update(command);

    if (item.slug !== previousSlug) {
      const existing = await this.repository.findBySlug(item.slug);
      if (existing && existing.id !== item.id) {
        throw new IngredientDictionaryAlreadyExistsException(item.name);
      }
    }

    return await this.repository.save(item);
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new IngredientDictionaryNotFoundException(id);
    }
  }
}
