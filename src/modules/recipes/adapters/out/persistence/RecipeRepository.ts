import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import {
  IRecipeRepository,
  RecipeSearchFilter,
  RecipeSearchResult,
} from '../../../ports/out/recipe/IRecipeRepository.js';
import { Recipe } from '../../../domain/entities/recipe/Recipe.js';
import { RecipeIngredient } from '../../../domain/entities/recipe/RecipeIngredient.js';
import { RecipeStep } from '../../../domain/entities/recipe/RecipeStep.js';
import { RecipeDifficulty } from '../../../domain/enums/recipe/RecipeDifficulty.js';
import { RecipeStatus } from '../../../domain/enums/recipe/RecipeStatus.js';
import { Category } from '../../../domain/entities/category/Category.js';
import { Prisma } from '../../../../../generated/prisma/client.js';

const RECIPE_INCLUDE = {
  author: {
    select: {
      id: true,
      displayName: true,
      username: true,
      avatarUrl: true,
      role: true,
    },
  },
  ingredients: true,
  steps: { orderBy: { stepNumber: 'asc' as const } },
  categories: true,
  tags: true,
  reviews: {
    where: { status: 'VISIBLE' as const, deletedAt: null },
    select: { rating: true },
  },
};

type PrismaRecipeWithRelations = Prisma.RecipeGetPayload<{
  include: typeof RECIPE_INCLUDE;
}>;

@Injectable()
export class RecipeRepository implements IRecipeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(recipe: Recipe): Promise<Recipe> {
    const categoryConnections = recipe.categories.map((name) => ({
      where: { slug: Category.slugify(name) },
      create: { name, slug: Category.slugify(name) },
    }));

    const tagConnections = recipe.tags.map((name) => ({
      where: { slug: Category.slugify(name) },
      create: { name, slug: Category.slugify(name) },
    }));

    const record = await this.prisma.recipe.upsert({
      where: { id: recipe.id },
      create: {
        id: recipe.id,
        title: recipe.title,
        slug: recipe.slug,
        description: recipe.description,
        thumbnailUrl: recipe.thumbnailUrl,
        videoUrl: recipe.videoUrl,
        cookingTimeMinutes: recipe.cookingTimeMinutes,
        difficulty: recipe.difficulty,
        servings: recipe.servings,
        region: recipe.region,
        status: recipe.status,
        viewCount: recipe.viewCount,
        authorId: recipe.authorId,
        deletedAt: recipe.deletedAt,
        createdAt: recipe.createdAt,
        categories: { connectOrCreate: categoryConnections },
        tags: { connectOrCreate: tagConnections },
        ingredients: {
          create: recipe.ingredients.map((item) => ({
            id: item.id,
            name: item.name,
            amount: item.amount,
            unit: item.unit,
          })),
        },
        steps: {
          create: recipe.steps.map((step) => ({
            id: step.id,
            stepNumber: step.stepNumber,
            stepLabel: step.stepLabel,
            instruction: step.instruction,
            imageUrl: step.imageUrl,
          })),
        },
      },
      update: {
        title: recipe.title,
        slug: recipe.slug,
        description: recipe.description,
        thumbnailUrl: recipe.thumbnailUrl,
        videoUrl: recipe.videoUrl,
        cookingTimeMinutes: recipe.cookingTimeMinutes,
        difficulty: recipe.difficulty,
        servings: recipe.servings,
        region: recipe.region,
        status: recipe.status,
        viewCount: recipe.viewCount,
        deletedAt: recipe.deletedAt,
        categories: {
          set: [],
          connectOrCreate: categoryConnections,
        },
        tags: {
          set: [],
          connectOrCreate: tagConnections,
        },
      },
      include: RECIPE_INCLUDE,
    });

    return this.toDomain(record);
  }

  async findById(id: string, includeDeleted = false): Promise<Recipe | null> {
    const record = await this.prisma.recipe.findUnique({
      where: { id },
      include: RECIPE_INCLUDE,
    });
    if (!record) return null;
    if (!includeDeleted && (record.status === 'DELETED' || record.deletedAt !== null)) {
      return null;
    }
    return this.toDomain(record);
  }

  async findBySlug(slug: string, includeDeleted = false): Promise<Recipe | null> {
    const record = await this.prisma.recipe.findUnique({
      where: { slug: slug.trim().toLowerCase() },
      include: RECIPE_INCLUDE,
    });
    if (!record) return null;
    if (!includeDeleted && (record.status === 'DELETED' || record.deletedAt !== null)) {
      return null;
    }
    return this.toDomain(record);
  }

  async findAll(includeDeleted = false): Promise<Recipe[]> {
    const records = await this.prisma.recipe.findMany({
      where: includeDeleted
        ? undefined
        : { status: { not: 'DELETED' }, deletedAt: null },
      include: RECIPE_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async search(filter: RecipeSearchFilter): Promise<RecipeSearchResult> {
    const andConditions: Prisma.RecipeWhereInput[] = [];

    if (!filter.includeDeleted) {
      andConditions.push({ status: { not: 'DELETED' }, deletedAt: null });
    }

    if (filter.status !== undefined) {
      andConditions.push({ status: filter.status });
    }

    if (filter.authorId && filter.authorId.trim().length > 0) {
      andConditions.push({ authorId: filter.authorId.trim() });
    }

    if (filter.difficulty !== undefined) {
      andConditions.push({ difficulty: filter.difficulty });
    }

    if (filter.region) {
      andConditions.push({
        region: { equals: filter.region.trim(), mode: 'insensitive' },
      });
    }

    if (filter.category) {
      const cat = filter.category.trim();
      andConditions.push({
        categories: {
          some: {
            OR: [
              { name: { equals: cat, mode: 'insensitive' } },
              { slug: { equals: cat.toLowerCase() } },
            ],
          },
        },
      });
    }

    if (filter.tag) {
      const tag = filter.tag.trim();
      andConditions.push({
        tags: {
          some: {
            OR: [
              { name: { equals: tag, mode: 'insensitive' } },
              { slug: { equals: tag.toLowerCase() } },
            ],
          },
        },
      });
    }

    if (filter.minCookingTime !== undefined || filter.maxCookingTime !== undefined) {
      andConditions.push({
        cookingTimeMinutes: {
          ...(filter.minCookingTime !== undefined ? { gte: filter.minCookingTime } : {}),
          ...(filter.maxCookingTime !== undefined ? { lte: filter.maxCookingTime } : {}),
        },
      });
    }

    if (filter.keyword && filter.keyword.trim().length > 0) {
      const kw = filter.keyword.trim();
      const matchingIds = await this.findAccentInsensitiveIdsByKeyword(kw);
      if (matchingIds !== null) {
        if (matchingIds.length === 0) {
          return { items: [], total: 0 };
        }
        andConditions.push({ id: { in: matchingIds } });
      } else {
        andConditions.push({
          OR: [
            { title: { contains: kw, mode: 'insensitive' } },
            { description: { contains: kw, mode: 'insensitive' } },
            { ingredients: { some: { name: { contains: kw, mode: 'insensitive' } } } },
            { tags: { some: { name: { contains: kw, mode: 'insensitive' } } } },
          ],
        });
      }
    }

    const where: Prisma.RecipeWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    let orderBy: Prisma.RecipeOrderByWithRelationInput;
    switch (filter.sortBy) {
      case 'mostViewed':
        orderBy = { viewCount: 'desc' };
        break;
      case 'cookingTime':
        orderBy = { cookingTimeMinutes: 'asc' };
        break;
      case 'latest':
      default:
        orderBy = { createdAt: 'desc' };
        break;
    }

    const skip = (filter.page - 1) * filter.limit;
    const [records, total] = await Promise.all([
      this.prisma.recipe.findMany({
        where,
        include: RECIPE_INCLUDE,
        orderBy,
        skip,
        take: filter.limit,
      }),
      this.prisma.recipe.count({ where }),
    ]);

    return {
      items: records.map((record) => this.toDomain(record)),
      total,
    };
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.prisma.recipe.deleteMany({ where: { id } });
    return result.count > 0;
  }

  /**
   * Accent-insensitive & Vietnamese `đ`/`Đ`-aware keyword match using PostgreSQL `unaccent`.
   * Matches title, description, region, ingredient names, tag names, and category names.
   * Returns `null` if the `unaccent` extension is unavailable so callers can gracefully fallback.
   */
  private async findAccentInsensitiveIdsByKeyword(keyword: string): Promise<string[] | null> {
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
        SELECT DISTINCT r.id
        FROM recipes r
        LEFT JOIN recipe_ingredients ri ON ri.recipe_id = r.id
        LEFT JOIN "_RecipeToTag" rt ON rt."A" = r.id
        LEFT JOIN tags t ON t.id = rt."B"
        LEFT JOIN "_CategoryToRecipe" cr ON cr."B" = r.id
        LEFT JOIN categories c ON c.id = cr."A"
        WHERE translate(unaccent(lower(r.title)), 'đ', 'd') LIKE ${pattern}
           OR translate(unaccent(lower(r.description)), 'đ', 'd') LIKE ${pattern}
           OR translate(unaccent(lower(COALESCE(r.region, ''))), 'đ', 'd') LIKE ${pattern}
           OR translate(unaccent(lower(COALESCE(ri.name, ''))), 'đ', 'd') LIKE ${pattern}
           OR translate(unaccent(lower(COALESCE(t.name, ''))), 'đ', 'd') LIKE ${pattern}
           OR translate(unaccent(lower(COALESCE(c.name, ''))), 'đ', 'd') LIKE ${pattern}
      `);
      return rows.map((row) => row.id);
    } catch {
      return null;
    }
  }

  private toDomain(record: PrismaRecipeWithRelations): Recipe {
    const reviewCount = record.reviews.length;
    const averageRating =
      reviewCount > 0
        ? Math.round(
            (record.reviews.reduce((sum, rev) => sum + rev.rating, 0) / reviewCount) * 10,
          ) / 10
        : 0;

    return new Recipe({
      id: record.id,
      title: record.title,
      slug: record.slug,
      description: record.description,
      thumbnailUrl: record.thumbnailUrl,
      videoUrl: record.videoUrl,
      cookingTimeMinutes: record.cookingTimeMinutes,
      difficulty: record.difficulty as RecipeDifficulty,
      servings: record.servings,
      region: record.region,
      categories: record.categories.map((c) => c.name),
      tags: record.tags.map((t) => t.name),
      ingredients: record.ingredients.map(
        (ing) =>
          new RecipeIngredient({
            id: ing.id,
            recipeId: ing.recipeId,
            name: ing.name,
            amount: ing.amount,
            unit: ing.unit,
          }),
      ),
      steps: record.steps.map(
        (step) =>
          new RecipeStep({
            id: step.id,
            recipeId: step.recipeId,
            stepNumber: step.stepNumber,
            stepLabel: step.stepLabel,
            instruction: step.instruction,
            imageUrl: step.imageUrl,
          }),
      ),
      status: record.status as RecipeStatus,
      authorId: record.authorId,
      author: record.author
        ? {
            id: record.author.id,
            displayName: record.author.displayName,
            username: record.author.username,
            avatarUrl: record.author.avatarUrl,
            role: record.author.role,
          }
        : null,
      viewCount: record.viewCount,
      averageRating,
      reviewCount,
      deletedAt: record.deletedAt,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
