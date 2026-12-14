import { InvalidTagDataException } from '../../exceptions/tag/InvalidTagDataException.js';

export interface TagProperties {
  id?: string;
  name: string;
  slug?: string;
  createdAt?: Date;
}

export class Tag {
  private readonly _id: string;
  private _name: string;
  private _slug: string;
  private readonly _createdAt: Date;

  constructor(props: TagProperties) {
    this.validate(props);

    this._id = props.id ?? crypto.randomUUID();
    this._name = props.name.trim();
    this._slug = props.slug?.trim() ? Tag.slugify(props.slug) : Tag.slugify(props.name);
    this._createdAt = props.createdAt ?? new Date();
  }

  private validate(props: TagProperties): void {
    if (!props.name || props.name.trim().length === 0) {
      throw new InvalidTagDataException('Tag name cannot be empty');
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

  get createdAt(): Date {
    return this._createdAt;
  }

  update(params: { name?: string; slug?: string }): void {
    if (params.name !== undefined) {
      if (params.name.trim().length === 0) {
        throw new InvalidTagDataException('Tag name cannot be empty');
      }
      this._name = params.name.trim();
      if (params.slug === undefined) {
        this._slug = Tag.slugify(this._name);
      }
    }

    if (params.slug !== undefined) {
      if (params.slug.trim().length === 0) {
        throw new InvalidTagDataException('Tag slug cannot be empty');
      }
      this._slug = Tag.slugify(params.slug);
    }
  }
}
