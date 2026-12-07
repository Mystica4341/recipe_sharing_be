import { Inject, Injectable } from '@nestjs/common';
import { CreateRecipeCommand, CreateRecipeUseCase } from '../ports/in/create-recipe.use-case.js';
import { GetRecipeUseCase } from '../ports/in/get-recipe.use-case.js';
import {
  RECIPE_REPOSITORY_PORT,
  type RecipeRepositoryPort,
} from '../ports/out/recipe-repository.port.js';
import { Recipe } from '../domain/entities/recipe/recipe.entity.js';
import { RecipeIngredient } from '../domain/entities/recipe/recipe-ingredient.entity.js';
import { RecipeStep } from '../domain/entities/recipe/recipe-step.entity.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/recipe-not-found.exception.js';

@Injectable()
export class RecipeService implements CreateRecipeUseCase, GetRecipeUseCase {
  constructor(
    @Inject(RECIPE_REPOSITORY_PORT)
    private readonly recipeRepository: RecipeRepositoryPort,
  ) {}

  async execute(command: CreateRecipeCommand): Promise<Recipe> {
    const recipe = new Recipe({
      title: command.title,
      slug: command.slug,
      description: command.description,
      thumbnailUrl: command.thumbnailUrl,
      videoUrl: command.videoUrl,
      cookingTimeMinutes: command.cookingTimeMinutes,
      difficulty: command.difficulty,
      servings: command.servings,
      region: command.region,
      categories: command.categories,
      tags: command.tags,
      ingredients: command.ingredients.map((item) => new RecipeIngredient(item)),
      steps: command.steps.map((step) => new RecipeStep(step)),
      authorId: command.authorId,
    });

    return await this.recipeRepository.save(recipe);
  }

  async getById(id: string): Promise<Recipe> {
    const recipe = await this.recipeRepository.findById(id);
    if (!recipe) {
      throw new RecipeNotFoundException(id);
    }
    return recipe;
  }

  async getAll(): Promise<Recipe[]> {
    return await this.recipeRepository.findAll();
  }
}
