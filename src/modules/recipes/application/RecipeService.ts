import { Inject, Injectable, Optional } from '@nestjs/common';
import { CreateRecipeCommand } from '../ports/in/recipe/ICreateRecipeUseCase.js';
import { UpdateRecipeCommand } from '../ports/in/recipe/IUpdateRecipeUseCase.js';
import {
  GetRecipeOptions,
  PaginatedRecipesResult,
  SearchRecipesQuery,
} from '../ports/in/recipe/IGetRecipeUseCase.js';
import { IRecipeService } from '../ports/in/recipe/IRecipeService.js';
import {
  MEDIA_SERVICE_PORT,
  type IMediaService,
} from '../ports/in/media/IMediaService.js';
import {
  RECIPE_REPOSITORY_PORT,
  type IRecipeRepository,
} from '../ports/out/recipe/IRecipeRepository.js';
import { Recipe } from '../domain/entities/recipe/Recipe.js';
import { RecipeIngredient } from '../domain/entities/recipe/RecipeIngredient.js';
import { parseIngredientAmountOrThrow } from '../domain/utils/IngredientAmount.js';
import { RecipeStep } from '../domain/entities/recipe/RecipeStep.js';
import { RecipeStatus } from '../domain/enums/recipe/RecipeStatus.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/RecipeNotFoundException.js';
import { RecipeSlugAlreadyExistsException } from '../domain/exceptions/recipe/RecipeSlugAlreadyExistsException.js';

@Injectable()
export class RecipeService implements IRecipeService {
  private static readonly DEFAULT_PAGE = 1;
  private static readonly DEFAULT_LIMIT = 12;
  private static readonly MAX_LIMIT = 50;

  constructor(
    @Inject(RECIPE_REPOSITORY_PORT)
    private readonly recipeRepository: IRecipeRepository,
    @Optional()
    @Inject(MEDIA_SERVICE_PORT)
    private readonly mediaService?: IMediaService,
  ) {}

  /**
   * Creates a new recipe in DRAFT status after ensuring its slug is unique.
   */
  async create(command: CreateRecipeCommand): Promise<Recipe> {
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
      ingredients: (command.ingredients ?? []).map(
        (item) =>
          new RecipeIngredient({
            name: item.name,
            amount: parseIngredientAmountOrThrow(item.amount),
            unit: item.unit,
          }),
      ),
      steps: (command.steps ?? []).map((step) => new RecipeStep(step)),
      authorId: command.authorId,
    });

    const existingWithSlug = await this.recipeRepository.findBySlug(recipe.slug, true);
    if (existingWithSlug) {
      throw new RecipeSlugAlreadyExistsException(recipe.slug);
    }

    return await this.recipeRepository.save(recipe);
  }

  /**
   * Updates recipe metadata, ingredients, and/or steps.
   * Ensures slug uniqueness if title or slug changes.
   */
  async update(id: string, command: UpdateRecipeCommand): Promise<Recipe> {
    const recipe = await this.findExistingOrThrow(id);

    // Check slug uniqueness before mutating the entity
    const candidateSlugSource =
      command.slug !== undefined ? command.slug : command.title;
    if (candidateSlugSource !== undefined && candidateSlugSource.trim().length > 0) {
      const candidateSlug = Recipe.slugify(candidateSlugSource);
      if (candidateSlug !== recipe.slug) {
        const existingWithSlug = await this.recipeRepository.findBySlug(candidateSlug, true);
        if (existingWithSlug && existingWithSlug.id !== recipe.id) {
          throw new RecipeSlugAlreadyExistsException(candidateSlug);
        }
      }
    }

    const previousThumbnailUrl = recipe.thumbnailUrl;
    recipe.updateDetails({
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
    });

    const saved = await this.recipeRepository.save(recipe);

    if (
      command.thumbnailUrl !== undefined &&
      previousThumbnailUrl &&
      previousThumbnailUrl !== saved.thumbnailUrl
    ) {
      await this.mediaService?.deleteImageByUrl(previousThumbnailUrl);
    }

    return saved;
  }

  /**
   * Transitions a recipe to PUBLISHED status (requires ingredients & steps).
   */
  async publish(id: string): Promise<Recipe> {
    const recipe = await this.findExistingOrThrow(id);
    recipe.publish();
    return await this.recipeRepository.save(recipe);
  }

  /**
   * Transitions a recipe to HIDDEN status without deleting it.
   */
  async hide(id: string): Promise<Recipe> {
    const recipe = await this.findExistingOrThrow(id);
    recipe.hide();
    return await this.recipeRepository.save(recipe);
  }

  /**
   * Moves a recipe back to DRAFT status.
   */
  async moveToDraft(id: string): Promise<Recipe> {
    const recipe = await this.findExistingOrThrow(id);
    recipe.moveToDraft();
    return await this.recipeRepository.save(recipe);
  }

  /**
   * Soft-deletes a recipe while preserving references (bookmarks, reviews).
   */
  async softDelete(id: string): Promise<Recipe> {
    const recipe = await this.findExistingOrThrow(id, true);
    recipe.softDelete();
    return await this.recipeRepository.save(recipe);
  }

  /**
   * Restores a soft-deleted recipe back to DRAFT status.
   */
  async restore(id: string): Promise<Recipe> {
    const recipe = await this.findExistingOrThrow(id, true);
    recipe.restore();
    return await this.recipeRepository.save(recipe);
  }

  /**
   * Retrieves a single recipe by ID, optionally enforcing published visibility or incrementing views.
   */
  async getById(id: string, options: GetRecipeOptions = {}): Promise<Recipe> {
    const recipe = await this.findExistingOrThrow(id, options.includeDeleted ?? false);

    if (options.onlyPublished && !recipe.isPublished()) {
      throw new RecipeNotFoundException(id);
    }

    if (options.incrementView) {
      recipe.incrementViewCount();
      await this.recipeRepository.save(recipe);
    }

    return recipe;
  }

  /**
   * Retrieves a single recipe by slug, optionally enforcing published visibility or incrementing views.
   */
  async getBySlug(slug: string, options: GetRecipeOptions = {}): Promise<Recipe> {
    const recipe = await this.recipeRepository.findBySlug(slug, options.includeDeleted ?? false);
    if (!recipe || (options.onlyPublished && !recipe.isPublished())) {
      throw new RecipeNotFoundException(slug);
    }

    if (options.incrementView) {
      recipe.incrementViewCount();
      await this.recipeRepository.save(recipe);
    }

    return recipe;
  }

  /**
   * Retrieves all non-deleted recipes (or all recipes if includeDeleted is true).
   */
  async getAll(includeDeleted = false): Promise<Recipe[]> {
    return await this.recipeRepository.findAll(includeDeleted);
  }

  /**
   * Multi-criteria recipe search with filtering, sorting, and pagination.
   */
  async search(query: SearchRecipesQuery = {}): Promise<PaginatedRecipesResult> {
    const page = Math.max(1, Math.floor(query.page ?? RecipeService.DEFAULT_PAGE));
    const limit = Math.min(
      RecipeService.MAX_LIMIT,
      Math.max(1, Math.floor(query.limit ?? RecipeService.DEFAULT_LIMIT)),
    );

    const { items, total } = await this.recipeRepository.search({
      keyword: query.keyword,
      category: query.category,
      tag: query.tag,
      authorId: query.authorId,
      difficulty: query.difficulty,
      region: query.region,
      minCookingTime: query.minCookingTime,
      maxCookingTime: query.maxCookingTime,
      status: query.status,
      includeDeleted: query.includeDeleted ?? false,
      sortBy: query.sortBy ?? 'latest',
      page,
      limit,
    });

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Returns top most-viewed published recipes (used for Admin Dashboard & Trending feed).
   */
  async getTopViewed(limit = 5): Promise<Recipe[]> {
    const safeLimit = Math.min(RecipeService.MAX_LIMIT, Math.max(1, Math.floor(limit)));
    const { items } = await this.recipeRepository.search({
      status: RecipeStatus.PUBLISHED,
      includeDeleted: false,
      sortBy: 'mostViewed',
      page: 1,
      limit: safeLimit,
    });
    return items;
  }

  private async findExistingOrThrow(id: string, includeDeleted = false): Promise<Recipe> {
    const recipe = await this.recipeRepository.findById(id, includeDeleted);
    if (!recipe) {
      throw new RecipeNotFoundException(id);
    }
    return recipe;
  }
}
