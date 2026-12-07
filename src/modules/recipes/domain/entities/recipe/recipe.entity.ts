import { RecipeDifficulty } from '../../enums/recipe/recipe-difficulty.enum.js';
import { RecipeStatus } from '../../enums/recipe/recipe-status.enum.js';
import { InvalidRecipeDataException } from '../../exceptions/recipe/invalid-recipe-data.exception.js';
import { RecipeIngredient } from './recipe-ingredient.entity.js';
import { RecipeStep } from './recipe-step.entity.js';

export interface RecipeProperties {
  id?: string;
  title: string;
  slug?: string;
  description: string;
  thumbnailUrl?: string | null;
  videoUrl?: string | null;
  cookingTimeMinutes: number;
  difficulty?: RecipeDifficulty;
  servings: number;
  region?: string | null;
  categories?: string[];
  tags?: string[];
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  status?: RecipeStatus;
  authorId: string;
  viewCount?: number;
  deletedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Recipe {
  private readonly _id: string;
  private _title: string;
  private _slug: string;
  private _description: string;
  private _thumbnailUrl: string | null;
  private _videoUrl: string | null;
  private _cookingTimeMinutes: number;
  private _difficulty: RecipeDifficulty;
  private _servings: number;
  private _region: string | null;
  private _categories: string[];
  private _tags: string[];
  private _ingredients: RecipeIngredient[];
  private _steps: RecipeStep[];
  private _status: RecipeStatus;
  private readonly _authorId: string;
  private _viewCount: number;
  private _deletedAt: Date | null;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: RecipeProperties) {
    this.validate(props);

    this._id = props.id ?? crypto.randomUUID();
    this._title = props.title.trim();
    this._slug = props.slug?.trim() ? this.normalizeSlug(props.slug) : this.generateSlug(props.title);
    this._description = props.description.trim();
    this._thumbnailUrl = props.thumbnailUrl ? props.thumbnailUrl.trim() : null;
    this._videoUrl = props.videoUrl ? props.videoUrl.trim() : null;
    this._cookingTimeMinutes = props.cookingTimeMinutes;
    this._difficulty = props.difficulty ?? RecipeDifficulty.MEDIUM;
    this._servings = props.servings;
    this._region = props.region ? props.region.trim() : null;
    this._categories = this.normalizeStringList(props.categories ?? []);
    this._tags = this.normalizeStringList(props.tags ?? []);
    this._ingredients = [...props.ingredients];
    this._steps = this.sortAndValidateSteps(props.steps);
    this._status = props.status ?? RecipeStatus.DRAFT;
    this._authorId = props.authorId.trim();
    this._viewCount = props.viewCount ?? 0;
    this._deletedAt = props.deletedAt ?? null;
    this._createdAt = props.createdAt ?? new Date();
    this._updatedAt = props.updatedAt ?? new Date();
  }

  private validate(props: RecipeProperties): void {
    if (!props.title || props.title.trim().length === 0) {
      throw new InvalidRecipeDataException('Recipe title cannot be empty');
    }
    if (props.cookingTimeMinutes < 0) {
      throw new InvalidRecipeDataException('Cooking time cannot be negative');
    }
    if (props.servings <= 0) {
      throw new InvalidRecipeDataException('Servings must be greater than zero');
    }
    if (!props.authorId || props.authorId.trim().length === 0) {
      throw new InvalidRecipeDataException('Author ID cannot be empty');
    }
    if (props.difficulty && !Object.values(RecipeDifficulty).includes(props.difficulty)) {
      throw new InvalidRecipeDataException(`Invalid recipe difficulty: ${props.difficulty}`);
    }
    if (props.status && !Object.values(RecipeStatus).includes(props.status)) {
      throw new InvalidRecipeDataException(`Invalid recipe status: ${props.status}`);
    }
    if (props.viewCount !== undefined && props.viewCount < 0) {
      throw new InvalidRecipeDataException('View count cannot be negative');
    }
  }

  private generateSlug(title: string): string {
    return this.normalizeSlug(title);
  }

  private normalizeSlug(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }

  private normalizeStringList(items: string[]): string[] {
    return Array.from(new Set(items.map((item) => item.trim()).filter((item) => item.length > 0)));
  }

  private sortAndValidateSteps(steps: RecipeStep[]): RecipeStep[] {
    const stepNumbers = new Set<number>();
    for (const step of steps) {
      if (stepNumbers.has(step.stepNumber)) {
        throw new InvalidRecipeDataException(`Duplicate step number: ${step.stepNumber}`);
      }
      stepNumbers.add(step.stepNumber);
    }
    return [...steps].sort((a, b) => a.stepNumber - b.stepNumber);
  }

  private ensureNotDeleted(action: string): void {
    if (this.isDeleted()) {
      throw new InvalidRecipeDataException(`Cannot ${action} of a deleted recipe`);
    }
  }

  // Getters
  get id(): string {
    return this._id;
  }

  get title(): string {
    return this._title;
  }

  get slug(): string {
    return this._slug;
  }

  get description(): string {
    return this._description;
  }

  get thumbnailUrl(): string | null {
    return this._thumbnailUrl;
  }

  get videoUrl(): string | null {
    return this._videoUrl;
  }

  get cookingTimeMinutes(): number {
    return this._cookingTimeMinutes;
  }

  get difficulty(): RecipeDifficulty {
    return this._difficulty;
  }

  get servings(): number {
    return this._servings;
  }

  get region(): string | null {
    return this._region;
  }

  get categories(): string[] {
    return [...this._categories];
  }

  get tags(): string[] {
    return [...this._tags];
  }

  get ingredients(): RecipeIngredient[] {
    return [...this._ingredients];
  }

  get steps(): RecipeStep[] {
    return [...this._steps];
  }

  get status(): RecipeStatus {
    return this._status;
  }

  get authorId(): string {
    return this._authorId;
  }

  get viewCount(): number {
    return this._viewCount;
  }

  get deletedAt(): Date | null {
    return this._deletedAt;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  // Domain Behaviors
  updateDetails(params: {
    title?: string;
    slug?: string;
    description?: string;
    thumbnailUrl?: string | null;
    videoUrl?: string | null;
    cookingTimeMinutes?: number;
    difficulty?: RecipeDifficulty;
    servings?: number;
    region?: string | null;
    categories?: string[];
    tags?: string[];
  }): void {
    this.ensureNotDeleted('update details');

    if (params.title !== undefined) {
      if (params.title.trim().length === 0) {
        throw new InvalidRecipeDataException('Recipe title cannot be empty');
      }
      this._title = params.title.trim();
      if (params.slug === undefined) {
        this._slug = this.generateSlug(this._title);
      }
    }

    if (params.slug !== undefined) {
      if (params.slug.trim().length === 0) {
        throw new InvalidRecipeDataException('Recipe slug cannot be empty');
      }
      this._slug = this.normalizeSlug(params.slug);
    }

    if (params.description !== undefined) {
      this._description = params.description.trim();
    }

    if (params.thumbnailUrl !== undefined) {
      this._thumbnailUrl = params.thumbnailUrl ? params.thumbnailUrl.trim() : null;
    }

    if (params.videoUrl !== undefined) {
      this._videoUrl = params.videoUrl ? params.videoUrl.trim() : null;
    }

    if (params.cookingTimeMinutes !== undefined) {
      if (params.cookingTimeMinutes < 0) {
        throw new InvalidRecipeDataException('Cooking time cannot be negative');
      }
      this._cookingTimeMinutes = params.cookingTimeMinutes;
    }

    if (params.difficulty !== undefined) {
      if (!Object.values(RecipeDifficulty).includes(params.difficulty)) {
        throw new InvalidRecipeDataException(`Invalid recipe difficulty: ${params.difficulty}`);
      }
      this._difficulty = params.difficulty;
    }

    if (params.servings !== undefined) {
      if (params.servings <= 0) {
        throw new InvalidRecipeDataException('Servings must be greater than zero');
      }
      this._servings = params.servings;
    }

    if (params.region !== undefined) {
      this._region = params.region ? params.region.trim() : null;
    }

    if (params.categories !== undefined) {
      this._categories = this.normalizeStringList(params.categories);
    }

    if (params.tags !== undefined) {
      this._tags = this.normalizeStringList(params.tags);
    }

    this._updatedAt = new Date();
  }

  updateIngredients(ingredients: RecipeIngredient[]): void {
    this.ensureNotDeleted('update ingredients');
    this._ingredients = [...ingredients];
    this._updatedAt = new Date();
  }

  updateSteps(steps: RecipeStep[]): void {
    this.ensureNotDeleted('update steps');
    this._steps = this.sortAndValidateSteps(steps);
    this._updatedAt = new Date();
  }

  publish(): void {
    this.ensureNotDeleted('publish');
    if (this._ingredients.length === 0) {
      throw new InvalidRecipeDataException('Cannot publish a recipe without ingredients');
    }
    if (this._steps.length === 0) {
      throw new InvalidRecipeDataException('Cannot publish a recipe without steps');
    }
    this._status = RecipeStatus.PUBLISHED;
    this._updatedAt = new Date();
  }

  hide(): void {
    this.ensureNotDeleted('hide');
    this._status = RecipeStatus.HIDDEN;
    this._updatedAt = new Date();
  }

  archive(): void {
    this.hide();
  }

  moveToDraft(): void {
    this.ensureNotDeleted('move to draft');
    this._status = RecipeStatus.DRAFT;
    this._updatedAt = new Date();
  }

  incrementViewCount(): void {
    this._viewCount += 1;
  }

  // Soft Delete Logic
  softDelete(): void {
    if (this.isDeleted()) {
      return;
    }
    this._status = RecipeStatus.DELETED;
    this._deletedAt = new Date();
    this._updatedAt = new Date();
  }

  restore(): void {
    if (!this.isDeleted()) {
      return;
    }
    this._status = RecipeStatus.DRAFT;
    this._deletedAt = null;
    this._updatedAt = new Date();
  }

  isDeleted(): boolean {
    return this._status === RecipeStatus.DELETED || this._deletedAt !== null;
  }

  isPublished(): boolean {
    return this._status === RecipeStatus.PUBLISHED && !this.isDeleted();
  }
}
