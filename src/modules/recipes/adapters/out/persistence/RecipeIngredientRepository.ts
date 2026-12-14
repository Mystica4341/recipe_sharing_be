import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import { IRecipeIngredientRepository } from '../../../ports/out/recipe/IRecipeIngredientRepository.js';
import { RecipeIngredient } from '../../../domain/entities/recipe/RecipeIngredient.js';
import type { RecipeIngredient as PrismaRecipeIngredient } from '../../../../../generated/prisma/client.js';

@Injectable()
export class RecipeIngredientRepository implements IRecipeIngredientRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(recipeId: string, ingredient: RecipeIngredient): Promise<RecipeIngredient> {
    const record = await this.prisma.recipeIngredient.upsert({
      where: { id: ingredient.id },
      create: {
        id: ingredient.id,
        recipeId,
        name: ingredient.name,
        amount: ingredient.amount,
        unit: ingredient.unit,
      },
      update: {
        name: ingredient.name,
        amount: ingredient.amount,
        unit: ingredient.unit,
      },
    });
    return this.toDomain(record);
  }

  async findById(id: string): Promise<RecipeIngredient | null> {
    const record = await this.prisma.recipeIngredient.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findByRecipeId(recipeId: string): Promise<RecipeIngredient[]> {
    const records = await this.prisma.recipeIngredient.findMany({
      where: { recipeId },
    });
    return records.map((record) => this.toDomain(record));
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.prisma.recipeIngredient.deleteMany({ where: { id } });
    return result.count > 0;
  }

  private toDomain(record: PrismaRecipeIngredient): RecipeIngredient {
    return new RecipeIngredient({
      id: record.id,
      recipeId: record.recipeId,
      name: record.name,
      amount: record.amount,
      unit: record.unit,
    });
  }
}
