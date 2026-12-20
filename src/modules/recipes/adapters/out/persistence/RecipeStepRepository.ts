import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import { IRecipeStepRepository } from '../../../ports/out/recipe/IRecipeStepRepository.js';
import { RecipeStep } from '../../../domain/entities/recipe/RecipeStep.js';
import type { RecipeStep as PrismaRecipeStep } from '../../../../../generated/prisma/client.js';

@Injectable()
export class RecipeStepRepository implements IRecipeStepRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(recipeId: string, step: RecipeStep): Promise<RecipeStep> {
    const record = await this.prisma.recipeStep.upsert({
      where: { id: step.id },
      create: {
        id: step.id,
        recipeId,
        stepNumber: step.stepNumber,
        stepLabel: step.stepLabel,
        instruction: step.instruction,
        imageUrl: step.imageUrl,
      },
      update: {
        stepNumber: step.stepNumber,
        stepLabel: step.stepLabel,
        instruction: step.instruction,
        imageUrl: step.imageUrl,
      },
    });
    return this.toDomain(record);
  }

  async findById(id: string): Promise<RecipeStep | null> {
    const record = await this.prisma.recipeStep.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findByRecipeId(recipeId: string): Promise<RecipeStep[]> {
    const records = await this.prisma.recipeStep.findMany({
      where: { recipeId },
      orderBy: { stepNumber: 'asc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async findByRecipeAndStepNumber(
    recipeId: string,
    stepNumber: number,
  ): Promise<RecipeStep | null> {
    const record = await this.prisma.recipeStep.findUnique({
      where: {
        recipeId_stepNumber: { recipeId, stepNumber },
      },
    });
    return record ? this.toDomain(record) : null;
  }

  async getMaxStepNumber(recipeId: string): Promise<number> {
    const result = await this.prisma.recipeStep.aggregate({
      where: { recipeId },
      _max: { stepNumber: true },
    });
    return result._max.stepNumber ?? 0;
  }

  async reorder(recipeId: string, orderedStepIds: string[]): Promise<RecipeStep[]> {
    await this.prisma.$transaction(async (tx) => {
      // Phase 1: shift to unique temporary negative values to avoid unique(recipeId, stepNumber) collisions
      for (let i = 0; i < orderedStepIds.length; i++) {
        await tx.recipeStep.update({
          where: { id: orderedStepIds[i] },
          data: { stepNumber: -(i + 1) },
        });
      }
      // Phase 2: assign final 1..N ordering
      for (let i = 0; i < orderedStepIds.length; i++) {
        await tx.recipeStep.update({
          where: { id: orderedStepIds[i] },
          data: { stepNumber: i + 1 },
        });
      }
    });

    return await this.findByRecipeId(recipeId);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.prisma.recipeStep.deleteMany({ where: { id } });
    return result.count > 0;
  }

  private toDomain(record: PrismaRecipeStep): RecipeStep {
    return new RecipeStep({
      id: record.id,
      recipeId: record.recipeId,
      stepNumber: record.stepNumber,
      stepLabel: record.stepLabel,
      instruction: record.instruction,
      imageUrl: record.imageUrl,
    });
  }
}
