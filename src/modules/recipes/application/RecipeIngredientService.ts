import { Inject, Injectable } from '@nestjs/common';
import {
  AddRecipeIngredientCommand,
  IRecipeIngredientService,
  UpdateRecipeIngredientCommand,
} from '../ports/in/recipe/IRecipeIngredientService.js';
import {
  RECIPE_INGREDIENT_REPOSITORY_PORT,
  type IRecipeIngredientRepository,
} from '../ports/out/recipe/IRecipeIngredientRepository.js';
import {
  RECIPE_REPOSITORY_PORT,
  type IRecipeRepository,
} from '../ports/out/recipe/IRecipeRepository.js';
import { RecipeIngredient } from '../domain/entities/recipe/RecipeIngredient.js';
import { parseIngredientAmountOrThrow } from '../domain/utils/IngredientAmount.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/RecipeNotFoundException.js';
import { RecipeIngredientNotFoundException } from '../domain/exceptions/recipe/RecipeIngredientNotFoundException.js';

@Injectable()
export class RecipeIngredientService implements IRecipeIngredientService {
  constructor(
    @Inject(RECIPE_INGREDIENT_REPOSITORY_PORT)
    private readonly ingredientRepository: IRecipeIngredientRepository,
    @Inject(RECIPE_REPOSITORY_PORT)
    private readonly recipeRepository: IRecipeRepository,
  ) {}

  async getByRecipeId(recipeId: string): Promise<RecipeIngredient[]> {
    await this.ensureRecipeExists(recipeId);
    return await this.ingredientRepository.findByRecipeId(recipeId);
  }

  async add(recipeId: string, command: AddRecipeIngredientCommand): Promise<RecipeIngredient> {
    await this.ensureRecipeExists(recipeId);
    const ingredient = new RecipeIngredient({
      recipeId,
      name: command.name,
      amount: parseIngredientAmountOrThrow(command.amount),
      unit: command.unit,
    });
    return await this.ingredientRepository.save(recipeId, ingredient);
  }

  async update(
    recipeId: string,
    id: string,
    command: UpdateRecipeIngredientCommand,
  ): Promise<RecipeIngredient> {
    await this.ensureRecipeExists(recipeId);
    const ingredient = await this.findBelongingOrThrow(recipeId, id);
    ingredient.update({
      name: command.name,
      amount:
        command.amount !== undefined ? parseIngredientAmountOrThrow(command.amount) : undefined,
      unit: command.unit,
    });
    return await this.ingredientRepository.save(recipeId, ingredient);
  }

  async delete(recipeId: string, id: string): Promise<void> {
    await this.ensureRecipeExists(recipeId);
    await this.findBelongingOrThrow(recipeId, id);
    await this.ingredientRepository.delete(id);
  }

  private async ensureRecipeExists(recipeId: string): Promise<void> {
    const recipe = await this.recipeRepository.findById(recipeId);
    if (!recipe) {
      throw new RecipeNotFoundException(recipeId);
    }
  }

  private async findBelongingOrThrow(recipeId: string, id: string): Promise<RecipeIngredient> {
    const ingredient = await this.ingredientRepository.findById(id);
    if (!ingredient || ingredient.recipeId !== recipeId) {
      throw new RecipeIngredientNotFoundException(id);
    }
    return ingredient;
  }
}
