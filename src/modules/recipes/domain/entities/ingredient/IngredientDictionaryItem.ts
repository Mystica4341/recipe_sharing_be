import { InvalidIngredientDictionaryDataException } from '../../exceptions/ingredient/InvalidIngredientDictionaryDataException.js';

export interface IngredientDictionaryItemProperties {
  id?: string;
  name: string;
  slug?: string;
  category?: string | null;
  defaultUnit?: string;
  createdAt?: Date;
}

export class IngredientDictionaryItem {
  private readonly _id: string;
  private _name: string;
  private _slug: string;
  private _category: string | null;
  private _defaultUnit: string;
  private readonly _createdAt: Date;

  constructor(props: IngredientDictionaryItemProperties) {
    const trimmedName = props.name?.trim() ?? '';
    if (trimmedName.length < 1 || trimmedName.length > 120) {
      throw new InvalidIngredientDictionaryDataException(
        'Ingredient name must be between 1 and 120 characters.',
      );
    }

    const trimmedUnit = (props.defaultUnit ?? 'g').trim();
    if (trimmedUnit.length < 1 || trimmedUnit.length > 40) {
      throw new InvalidIngredientDictionaryDataException(
        'Default unit must be between 1 and 40 characters.',
      );
    }

    this._id = props.id ?? crypto.randomUUID();
    this._name = trimmedName;
    this._slug = props.slug?.trim()
      ? IngredientDictionaryItem.slugify(props.slug)
      : IngredientDictionaryItem.slugify(trimmedName);
    this._category = props.category?.trim() || null;
    this._defaultUnit = trimmedUnit;
    this._createdAt = props.createdAt ?? new Date();
  }

  static slugify(value: string): string {
    const slug = value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!slug) {
      throw new InvalidIngredientDictionaryDataException(
        'Ingredient name must contain at least one letter or digit.',
      );
    }
    return slug;
  }

  get id(): string {
    return this._id;
  }

  get name(): string {
    return this._name;
  }

  get slug(): string {
    return this._slug;
  }

  get category(): string | null {
    return this._category;
  }

  get defaultUnit(): string {
    return this._defaultUnit;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  update(params: { name?: string; category?: string | null; defaultUnit?: string }): void {
    if (params.name !== undefined) {
      const trimmed = params.name.trim();
      if (trimmed.length < 1 || trimmed.length > 120) {
        throw new InvalidIngredientDictionaryDataException(
          'Ingredient name must be between 1 and 120 characters.',
        );
      }
      this._name = trimmed;
      this._slug = IngredientDictionaryItem.slugify(trimmed);
    }

    if (params.category !== undefined) {
      this._category = params.category?.trim() || null;
    }

    if (params.defaultUnit !== undefined) {
      const trimmedUnit = params.defaultUnit.trim();
      if (trimmedUnit.length < 1 || trimmedUnit.length > 40) {
        throw new InvalidIngredientDictionaryDataException(
          'Default unit must be between 1 and 40 characters.',
        );
      }
      this._defaultUnit = trimmedUnit;
    }
  }
}
