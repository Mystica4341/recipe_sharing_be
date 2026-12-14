import { Tag } from '../../../domain/entities/tag/Tag.js';

export interface CreateTagCommand {
  name: string;
  slug?: string;
}

export interface UpdateTagCommand {
  name?: string;
  slug?: string;
}

export const TAG_SERVICE_PORT = Symbol('TAG_SERVICE_PORT');

export interface ITagService {
  create(command: CreateTagCommand): Promise<Tag>;
  getById(id: string): Promise<Tag>;
  getBySlug(slug: string): Promise<Tag>;
  getAll(): Promise<Tag[]>;
  update(id: string, command: UpdateTagCommand): Promise<Tag>;
  delete(id: string): Promise<void>;
}
