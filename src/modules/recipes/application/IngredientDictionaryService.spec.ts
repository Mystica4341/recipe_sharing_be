import { describe, expect, it, vi } from 'vitest';
import { IngredientDictionaryItem } from '../domain/entities/ingredient/IngredientDictionaryItem.js';
import { IngredientDictionaryAlreadyExistsException } from '../domain/exceptions/ingredient/IngredientDictionaryAlreadyExistsException.js';
import { IngredientDictionaryNotFoundException } from '../domain/exceptions/ingredient/IngredientDictionaryNotFoundException.js';
import { type IIngredientDictionaryRepository } from '../ports/out/ingredient/IIngredientDictionaryRepository.js';
import { IngredientDictionaryService } from './IngredientDictionaryService.js';

function createMockRepo() {
  const save = vi.fn(async (item: IngredientDictionaryItem) => item);
  const findById = vi.fn(async (): Promise<IngredientDictionaryItem | null> => null);
  const findBySlug = vi.fn(async (): Promise<IngredientDictionaryItem | null> => null);
  const findAll = vi.fn(async (): Promise<IngredientDictionaryItem[]> => []);
  const remove = vi.fn(async () => true);

  const repo: IIngredientDictionaryRepository = {
    save,
    findById,
    findBySlug,
    findAll,
    delete: remove,
  };

  return { repo, save, findById, findBySlug, findAll, remove };
}

describe('IngredientDictionaryService', () => {
  it('creates an ingredient with Vietnamese accent-safe slug and default unit', async () => {
    const { repo, save } = createMockRepo();
    const service = new IngredientDictionaryService(repo);

    const created = await service.create({
      name: 'Đậu hũ non',
      category: 'Đạm thực vật',
      defaultUnit: 'miếng',
    });

    expect(created.slug).toBe('dau-hu-non');
    expect(created.defaultUnit).toBe('miếng');
    expect(save).toHaveBeenCalledOnce();
  });

  it('rejects duplicate ingredient slugs', async () => {
    const { repo, findBySlug } = createMockRepo();
    findBySlug.mockResolvedValueOnce(
      new IngredientDictionaryItem({ name: 'Khoai tây', defaultUnit: 'củ' }),
    );
    const service = new IngredientDictionaryService(repo);

    await expect(service.create({ name: 'Khoai Tây', defaultUnit: 'củ' })).rejects.toThrow(
      IngredientDictionaryAlreadyExistsException,
    );
  });

  it('updates ingredient name, category and defaultUnit cleanly', async () => {
    const existing = new IngredientDictionaryItem({
      id: 'ing-1',
      name: 'Muối',
      category: 'Gia vị',
      defaultUnit: 'g',
    });
    const { repo, findById } = createMockRepo();
    findById.mockResolvedValueOnce(existing);
    const service = new IngredientDictionaryService(repo);

    const updated = await service.update('ing-1', {
      name: 'Muối tinh',
      defaultUnit: 'tsp',
    });

    expect(updated.slug).toBe('muoi-tinh');
    expect(updated.defaultUnit).toBe('tsp');
  });

  it('throws NotFoundException when deleting unknown ingredient', async () => {
    const { repo, remove } = createMockRepo();
    remove.mockResolvedValueOnce(false);
    const service = new IngredientDictionaryService(repo);

    await expect(service.delete('missing-id')).rejects.toThrow(
      IngredientDictionaryNotFoundException,
    );
  });
});
