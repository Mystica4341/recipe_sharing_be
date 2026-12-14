import { Inject, Injectable } from '@nestjs/common';
import {
  CreateTagCommand,
  ITagService,
  UpdateTagCommand,
} from '../ports/in/tag/ITagService.js';
import {
  TAG_REPOSITORY_PORT,
  type ITagRepository,
} from '../ports/out/tag/ITagRepository.js';
import { Tag } from '../domain/entities/tag/Tag.js';
import { TagNotFoundException } from '../domain/exceptions/tag/TagNotFoundException.js';
import { TagAlreadyExistsException } from '../domain/exceptions/tag/TagAlreadyExistsException.js';

@Injectable()
export class TagService implements ITagService {
  constructor(
    @Inject(TAG_REPOSITORY_PORT)
    private readonly tagRepository: ITagRepository,
  ) {}

  async create(command: CreateTagCommand): Promise<Tag> {
    const tag = new Tag({
      name: command.name,
      slug: command.slug,
    });

    const existingName = await this.tagRepository.findByName(tag.name);
    if (existingName) {
      throw new TagAlreadyExistsException('name', tag.name);
    }

    const existingSlug = await this.tagRepository.findBySlug(tag.slug);
    if (existingSlug) {
      throw new TagAlreadyExistsException('slug', tag.slug);
    }

    return await this.tagRepository.save(tag);
  }

  async getById(id: string): Promise<Tag> {
    const tag = await this.tagRepository.findById(id);
    if (!tag) {
      throw new TagNotFoundException(id);
    }
    return tag;
  }

  async getBySlug(slug: string): Promise<Tag> {
    const normalized = Tag.slugify(slug);
    const tag = await this.tagRepository.findBySlug(normalized);
    if (!tag) {
      throw new TagNotFoundException(normalized);
    }
    return tag;
  }

  async getAll(): Promise<Tag[]> {
    return await this.tagRepository.findAll();
  }

  async update(id: string, command: UpdateTagCommand): Promise<Tag> {
    const tag = await this.getById(id);

    if (command.name !== undefined && command.name.trim().length > 0) {
      const normalizedName = command.name.trim();
      if (normalizedName.toLowerCase() !== tag.name.toLowerCase()) {
        const existingName = await this.tagRepository.findByName(normalizedName);
        if (existingName && existingName.id !== tag.id) {
          throw new TagAlreadyExistsException('name', normalizedName);
        }
      }
    }

    const candidateSlugSource = command.slug !== undefined ? command.slug : command.name;
    if (candidateSlugSource !== undefined && candidateSlugSource.trim().length > 0) {
      const candidateSlug = Tag.slugify(candidateSlugSource);
      if (candidateSlug !== tag.slug) {
        const existingSlug = await this.tagRepository.findBySlug(candidateSlug);
        if (existingSlug && existingSlug.id !== tag.id) {
          throw new TagAlreadyExistsException('slug', candidateSlug);
        }
      }
    }

    tag.update(command);
    return await this.tagRepository.save(tag);
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.tagRepository.delete(id);
    if (!deleted) {
      throw new TagNotFoundException(id);
    }
  }
}
