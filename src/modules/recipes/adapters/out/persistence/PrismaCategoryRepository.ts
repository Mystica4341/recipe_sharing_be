import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import { ICategoryRepository } from '../../../ports/out/category/ICategoryRepository.js';
import { Category } from '../../../domain/entities/category/Category.js';
import type { Category as PrismaCategory } from '../../../../../generated/prisma/client.js';

@Injectable()
export class PrismaCategoryRepository implements ICategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(category: Category): Promise<Category> {
    const record = await this.prisma.category.upsert({
      where: { id: category.id },
      create: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        createdAt: category.createdAt,
      },
      update: {
        name: category.name,
        slug: category.slug,
        description: category.description,
      },
    });

    return this.toDomain(record);
  }

  async findById(id: string): Promise<Category | null> {
    const record = await this.prisma.category.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findBySlug(slug: string): Promise<Category | null> {
    const record = await this.prisma.category.findUnique({
      where: { slug: slug.trim().toLowerCase() },
    });
    return record ? this.toDomain(record) : null;
  }

  async findByName(name: string): Promise<Category | null> {
    const record = await this.prisma.category.findFirst({
      where: { name: { equals: name.trim(), mode: 'insensitive' } },
    });
    return record ? this.toDomain(record) : null;
  }

  async findAll(): Promise<Category[]> {
    const records = await this.prisma.category.findMany({
      orderBy: { name: 'asc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.prisma.category.deleteMany({ where: { id } });
    return result.count > 0;
  }

  private toDomain(record: PrismaCategory): Category {
    return new Category({
      id: record.id,
      name: record.name,
      slug: record.slug,
      description: record.description,
      createdAt: record.createdAt,
    });
  }
}
