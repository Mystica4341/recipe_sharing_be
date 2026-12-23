import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import { IngredientDictionaryItem } from '../../../domain/entities/ingredient/IngredientDictionaryItem.js';
import { IIngredientDictionaryRepository } from '../../../ports/out/ingredient/IIngredientDictionaryRepository.js';

@Injectable()
export class IngredientDictionaryRepository implements IIngredientDictionaryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(item: IngredientDictionaryItem): Promise<IngredientDictionaryItem> {
    const record = await this.prisma.ingredientDictionary.upsert({
      where: { id: item.id },
      create: {
        id: item.id,
        name: item.name,
        slug: item.slug,
        category: item.category,
        defaultUnit: item.defaultUnit,
        createdAt: item.createdAt,
      },
      update: {
        name: item.name,
        slug: item.slug,
        category: item.category,
        defaultUnit: item.defaultUnit,
      },
    });
    return this.toDomain(record);
  }

  async findById(id: string): Promise<IngredientDictionaryItem | null> {
    const record = await this.prisma.ingredientDictionary.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findBySlug(slug: string): Promise<IngredientDictionaryItem | null> {
    const record = await this.prisma.ingredientDictionary.findUnique({
      where: { slug: slug.trim().toLowerCase() },
    });
    return record ? this.toDomain(record) : null;
  }

  async findAll(params?: {
    keyword?: string;
    category?: string;
    limit?: number;
  }): Promise<IngredientDictionaryItem[]> {
    const andConditions: Prisma.IngredientDictionaryWhereInput[] = [];

    if (params?.category && params.category.trim().length > 0) {
      andConditions.push({
        category: { equals: params.category.trim(), mode: 'insensitive' },
      });
    }

    if (params?.keyword && params.keyword.trim().length > 0) {
      const kw = params.keyword.trim();
      const matchingIds = await this.findAccentInsensitiveIds(kw);
      if (matchingIds !== null) {
        if (matchingIds.length === 0) return [];
        andConditions.push({ id: { in: matchingIds } });
      } else {
        andConditions.push({
          OR: [
            { name: { contains: kw, mode: 'insensitive' } },
            { category: { contains: kw, mode: 'insensitive' } },
          ],
        });
      }
    }

    const where: Prisma.IngredientDictionaryWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    const records = await this.prisma.ingredientDictionary.findMany({
      where,
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
      take: params?.limit ? Math.min(200, Math.max(1, params.limit)) : undefined,
    });

    return records.map((record) => this.toDomain(record));
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.prisma.ingredientDictionary.deleteMany({ where: { id } });
    return result.count > 0;
  }

  private async findAccentInsensitiveIds(keyword: string): Promise<string[] | null> {
    const normalized = keyword
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .trim();

    if (!normalized) return [];
    const pattern = `%${normalized}%`;

    try {
      const rows = await this.prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        SELECT id
        FROM ingredient_dictionary
        WHERE translate(unaccent(lower(name)), 'đ', 'd') LIKE ${pattern}
           OR translate(unaccent(lower(COALESCE(category, ''))), 'đ', 'd') LIKE ${pattern}
      `);
      return rows.map((row) => row.id);
    } catch {
      return null;
    }
  }

  private toDomain(record: {
    id: string;
    name: string;
    slug: string;
    category: string | null;
    defaultUnit: string;
    createdAt: Date;
  }): IngredientDictionaryItem {
    return new IngredientDictionaryItem({
      id: record.id,
      name: record.name,
      slug: record.slug,
      category: record.category,
      defaultUnit: record.defaultUnit,
      createdAt: record.createdAt,
    });
  }
}
