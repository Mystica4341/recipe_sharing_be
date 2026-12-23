import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  AddRecipeStepCommand,
  IRecipeStepService,
  UpdateRecipeStepCommand,
} from '../ports/in/recipe/IRecipeStepService.js';
import {
  MEDIA_SERVICE_PORT,
  type IMediaService,
} from '../ports/in/media/IMediaService.js';
import {
  RECIPE_STEP_REPOSITORY_PORT,
  type IRecipeStepRepository,
} from '../ports/out/recipe/IRecipeStepRepository.js';
import {
  RECIPE_REPOSITORY_PORT,
  type IRecipeRepository,
} from '../ports/out/recipe/IRecipeRepository.js';
import { RecipeStep } from '../domain/entities/recipe/RecipeStep.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/RecipeNotFoundException.js';
import { RecipeStepNotFoundException } from '../domain/exceptions/recipe/RecipeStepNotFoundException.js';
import { RecipeStepNumberAlreadyExistsException } from '../domain/exceptions/recipe/RecipeStepNumberAlreadyExistsException.js';
import { InvalidRecipeDataException } from '../domain/exceptions/recipe/InvalidRecipeDataException.js';

@Injectable()
export class RecipeStepService implements IRecipeStepService {
  constructor(
    @Inject(RECIPE_STEP_REPOSITORY_PORT)
    private readonly stepRepository: IRecipeStepRepository,
    @Inject(RECIPE_REPOSITORY_PORT)
    private readonly recipeRepository: IRecipeRepository,
    @Optional()
    @Inject(MEDIA_SERVICE_PORT)
    private readonly mediaService?: IMediaService,
  ) {}

  async getByRecipeId(recipeId: string): Promise<RecipeStep[]> {
    await this.ensureRecipeExists(recipeId);
    return await this.stepRepository.findByRecipeId(recipeId);
  }

  async add(recipeId: string, command: AddRecipeStepCommand): Promise<RecipeStep> {
    await this.ensureRecipeExists(recipeId);

    let stepNumber = command.stepNumber;
    if (stepNumber === undefined) {
      const maxStepNumber = await this.stepRepository.getMaxStepNumber(recipeId);
      stepNumber = maxStepNumber + 1;
    } else {
      const existing = await this.stepRepository.findByRecipeAndStepNumber(recipeId, stepNumber);
      if (existing) {
        throw new RecipeStepNumberAlreadyExistsException(recipeId, stepNumber);
      }
    }

    const step = new RecipeStep({
      recipeId,
      stepNumber,
      stepLabel: command.stepLabel,
      instruction: command.instruction,
      imageUrl: command.imageUrl,
    });

    return await this.stepRepository.save(recipeId, step);
  }

  async update(
    recipeId: string,
    id: string,
    command: UpdateRecipeStepCommand,
  ): Promise<RecipeStep> {
    await this.ensureRecipeExists(recipeId);
    const step = await this.findBelongingOrThrow(recipeId, id);

    if (command.stepNumber !== undefined && command.stepNumber !== step.stepNumber) {
      const existing = await this.stepRepository.findByRecipeAndStepNumber(
        recipeId,
        command.stepNumber,
      );
      if (existing && existing.id !== step.id) {
        throw new RecipeStepNumberAlreadyExistsException(recipeId, command.stepNumber);
      }
    }

    const previousImageUrl = step.imageUrl;
    step.update(command);
    const saved = await this.stepRepository.save(recipeId, step);

    if (
      command.imageUrl !== undefined &&
      previousImageUrl &&
      previousImageUrl !== saved.imageUrl
    ) {
      await this.mediaService?.deleteImageByUrl(previousImageUrl);
    }

    return saved;
  }

  async reorder(recipeId: string, orderedStepIds: string[]): Promise<RecipeStep[]> {
    await this.ensureRecipeExists(recipeId);

    const existingSteps = await this.stepRepository.findByRecipeId(recipeId);
    const existingIds = new Set(existingSteps.map((s) => s.id));
    const requestedIds = new Set(orderedStepIds);

    if (
      orderedStepIds.length !== existingSteps.length ||
      requestedIds.size !== existingSteps.length ||
      orderedStepIds.some((stepId) => !existingIds.has(stepId))
    ) {
      throw new InvalidRecipeDataException(
        'stepIds must contain all and only the existing step IDs of this recipe without duplicates',
      );
    }

    return await this.stepRepository.reorder(recipeId, orderedStepIds);
  }

  async delete(recipeId: string, id: string): Promise<void> {
    await this.ensureRecipeExists(recipeId);
    const step = await this.findBelongingOrThrow(recipeId, id);
    const previousImageUrl = step.imageUrl;
    await this.stepRepository.delete(id);

    if (previousImageUrl) {
      await this.mediaService?.deleteImageByUrl(previousImageUrl);
    }
  }

  private async ensureRecipeExists(recipeId: string): Promise<void> {
    const recipe = await this.recipeRepository.findById(recipeId);
    if (!recipe) {
      throw new RecipeNotFoundException(recipeId);
    }
  }

  private async findBelongingOrThrow(recipeId: string, id: string): Promise<RecipeStep> {
    const step = await this.stepRepository.findById(id);
    if (!step || step.recipeId !== recipeId) {
      throw new RecipeStepNotFoundException(id);
    }
    return step;
  }
}
