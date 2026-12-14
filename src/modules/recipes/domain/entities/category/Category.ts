import { InvalidCategoryDataException } from '../../exceptions/category/InvalidCategoryDataException.js';

export interface CategoryProperties {
  id?: string;
  name: string;
  slug?: string;
  description?: string | null;
  createdAt?: Date;
}

export class Category {
  private readonly _id: string;
  private _name: string;
  private _slug: string;
  private _description: string | null;
  private readonly _createdAt: Date;

  constructor(props: CategoryProperties) {
    this.validate(props);

    this._id = props.id ?? crypto.randomUUID();
    this._name = props.name.trim();
    this._slug = props.slug?.trim() ? Category.slugify(props.slug) : Category.slugify(props.name);
    this._description = props.description?.trim() ? props.description.trim() : null;
    this._createdAt = props.createdAt ?? new Date();
  }

  private validate(props: CategoryProperties): void {
    if (!props.name || props.name.trim().length === 0) {
      throw new InvalidCategoryDataException('Category name cannot be empty');
    }
  }

  static slugify(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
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

  get description(): string | null {
    return this._description;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  update(params: { name?: string; slug?: string; description?: string | null }): void {
    if (params.name !== undefined) {
      if (params.name.trim().length === 0) {
        throw new InvalidCategoryDataException('Category name cannot be empty');
      }
      this._name = params.name.trim();
      if (params.slug === undefined) {
        this._slug = Category.slugify(this._name);
      }
    }

    if (params.slug !== undefined) {
      if (params.slug.trim().length === 0) {
        throw new InvalidCategoryDataException('Category slug cannot be empty');
      }
      this._slug = Category.slugify(params.slug);
    }

    if (params.description !== undefined) {
      this._description = params.description?.trim() ? params.description.trim() : null;
    }
  }
}
