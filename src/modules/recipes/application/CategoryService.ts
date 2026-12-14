import { Inject, Injectable } from '@nestjs/common';
import { CreateCategoryCommand } from '../ports/in/category/ICreateCategoryUseCase.js';
import { UpdateCategoryCommand } from '../ports/in/category/IUpdateCategoryUseCase.js';
import { ICategoryService } from '../ports/in/category/ICategoryService.js';
import {
  CATEGORY_REPOSITORY_PORT,
  type ICategoryRepository,
} from '../ports/out/category/ICategoryRepository.js';
import { Category } from '../domain/entities/category/Category.js';
import { CategoryNotFoundException } from '../domain/exceptions/category/CategoryNotFoundException.js';
import { CategoryAlreadyExistsException } from '../domain/exceptions/category/CategoryAlreadyExistsException.js';

@Injectable()
export class CategoryService implements ICategoryService {
  constructor(
    @Inject(CATEGORY_REPOSITORY_PORT)
    private readonly categoryRepository: ICategoryRepository,
  ) {}

  async create(command: CreateCategoryCommand): Promise<Category> {
    const category = new Category({
      name: command.name,
      slug: command.slug,
      description: command.description,
    });

    const existingName = await this.categoryRepository.findByName(category.name);
    if (existingName) {
      throw new CategoryAlreadyExistsException('name', category.name);
    }

    const existingSlug = await this.categoryRepository.findBySlug(category.slug);
    if (existingSlug) {
      throw new CategoryAlreadyExistsException('slug', category.slug);
    }

    return await this.categoryRepository.save(category);
  }

  async getById(id: string): Promise<Category> {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new CategoryNotFoundException(id);
    }
    return category;
  }

  async getBySlug(slug: string): Promise<Category> {
    const normalized = Category.slugify(slug);
    const category = await this.categoryRepository.findBySlug(normalized);
    if (!category) {
      throw new CategoryNotFoundException(normalized);
    }
    return category;
  }

  async getAll(): Promise<Category[]> {
    return await this.categoryRepository.findAll();
  }

  async update(id: string, command: UpdateCategoryCommand): Promise<Category> {
    const category = await this.getById(id);

    if (command.name !== undefined && command.name.trim().length > 0) {
      const normalizedName = command.name.trim();
      if (normalizedName.toLowerCase() !== category.name.toLowerCase()) {
        const existingName = await this.categoryRepository.findByName(normalizedName);
        if (existingName && existingName.id !== category.id) {
          throw new CategoryAlreadyExistsException('name', normalizedName);
        }
      }
    }

    const candidateSlugSource = command.slug !== undefined ? command.slug : command.name;
    if (candidateSlugSource !== undefined && candidateSlugSource.trim().length > 0) {
      const candidateSlug = Category.slugify(candidateSlugSource);
      if (candidateSlug !== category.slug) {
        const existingSlug = await this.categoryRepository.findBySlug(candidateSlug);
        if (existingSlug && existingSlug.id !== category.id) {
          throw new CategoryAlreadyExistsException('slug', candidateSlug);
        }
      }
    }

    category.update(command);
    return await this.categoryRepository.save(category);
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.categoryRepository.delete(id);
    if (!deleted) {
      throw new CategoryNotFoundException(id);
    }
  }
}
