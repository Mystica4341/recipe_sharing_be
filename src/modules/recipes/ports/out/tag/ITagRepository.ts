import { Tag } from '../../../domain/entities/tag/Tag.js';

export const TAG_REPOSITORY_PORT = Symbol('TAG_REPOSITORY_PORT');

export interface ITagRepository {
  save(tag: Tag): Promise<Tag>;
  findById(id: string): Promise<Tag | null>;
  findBySlug(slug: string): Promise<Tag | null>;
  findByName(name: string): Promise<Tag | null>;
  findAll(): Promise<Tag[]>;
  delete(id: string): Promise<boolean>;
}
