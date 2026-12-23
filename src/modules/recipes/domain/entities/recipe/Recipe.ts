import { RecipeDifficulty } from '../../enums/recipe/RecipeDifficulty.js';
import { RecipeStatus } from '../../enums/recipe/RecipeStatus.js';
import { InvalidRecipeDataException } from '../../exceptions/recipe/InvalidRecipeDataException.js';
import { RecipeIngredient } from './RecipeIngredient.js';
import { RecipeStep } from './RecipeStep.js';

export interface RecipeAuthorSummary {
  id: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  role: string;
}

/**
 * Input properties required to construct or rehydrate a Recipe domain entity.
 * Optional fields receive safe defaults inside the constructor.
 */
export interface RecipeProperties {
  /** Unique identifier (UUID). Auto-generated if omitted. */
  id?: string;
  /** Display name of the dish (e.g., "Phở Bò Hà Nội"). */
  title: string;
  /** URL-friendly identifier (e.g., "pho-bo-ha-noi"). Auto-generated from title if omitted. */
  slug?: string;
  /** Short overview or story describing the recipe. */
  description: string;
  /** Cover image URL hosted on Cloudinary (optional). */
  thumbnailUrl?: string | null;
  /** Tutorial video URL such as YouTube or Cloudinary video (optional). */
  videoUrl?: string | null;
  /** Total cooking time in minutes (must be >= 0). */
  cookingTimeMinutes: number;
  /** Skill level required (EASY | MEDIUM | HARD). Defaults to MEDIUM. */
  difficulty?: RecipeDifficulty;
  /** Number of portions/servings the recipe yields (must be > 0). */
  servings: number;
  /** Culinary origin or region (e.g., "Northern Vietnam", "Asian", "Western"). */
  region?: string | null;
  /** High-level categories used for landing-page filtering (e.g., "Vegan", "Soup"). */
  categories?: string[];
  /** Searchable keywords/labels (e.g., "Beef", "Breakfast", "Weight Loss"). */
  tags?: string[];
  /** Structured list of ingredients (name + amount + unit) for interactive checklists. */
  ingredients: RecipeIngredient[];
  /** Ordered step-by-step cooking instructions (each with optional illustration image). */
  steps: RecipeStep[];
  /** Publication lifecycle status (DRAFT | PUBLISHED | HIDDEN | DELETED). Defaults to DRAFT. */
  status?: RecipeStatus;
  /** ID of the user (Admin in MVP Phase 1) who authored the recipe. */
  authorId: string;
  /** Enriched summary of the author who created this recipe. */
  author?: RecipeAuthorSummary | null;
  /** Number of detail page views (used for Top 5 trending analytics). Defaults to 0. */
  viewCount?: number;
  /** Computed average rating across visible community reviews (0 when unrated). */
  averageRating?: number;
  /** Computed count of visible community reviews. */
  reviewCount?: number;
  /** Timestamp when soft-deleted; null if the recipe has not been deleted. */
  deletedAt?: Date | null;
  /** Creation timestamp. Defaults to current time. */
  createdAt?: Date;
  /** Last modification timestamp. Defaults to current time. */
  updatedAt?: Date;
}

/**
 * Recipe Aggregate Root (Hexagonal Domain Layer).
 *
 * Pure TypeScript entity with zero framework or ORM dependencies.
 * All mutable state is encapsulated behind private fields and can only be changed
 * through validated domain methods (DDD encapsulation).
 */
export class Recipe {
  // Identity & immutable metadata
  private readonly _id: string;
  private readonly _authorId: string;
  private readonly _author: RecipeAuthorSummary | null;
  private readonly _createdAt: Date;

  // Core descriptive details & media
  private _title: string;
  private _slug: string;
  private _description: string;
  private _thumbnailUrl: string | null;
  private _videoUrl: string | null;

  // Filtering & discovery attributes
  private _cookingTimeMinutes: number;
  private _difficulty: RecipeDifficulty;
  private _servings: number;
  private _region: string | null;
  private _categories: string[];
  private _tags: string[];

  // Structured child entities
  private _ingredients: RecipeIngredient[];
  private _steps: RecipeStep[];

  // Lifecycle, analytics & soft-delete tracking
  private _status: RecipeStatus;
  private _viewCount: number;
  private _averageRating: number;
  private _reviewCount: number;
  private _deletedAt: Date | null;
  private _updatedAt: Date;

  constructor(props: RecipeProperties) {
    // Enforce domain invariants before assigning any state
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
    this._author = props.author ?? null;
    this._viewCount = props.viewCount ?? 0;
    this._averageRating = props.averageRating ?? 0;
    this._reviewCount = props.reviewCount ?? 0;
    this._deletedAt = props.deletedAt ?? null;
    this._createdAt = props.createdAt ?? new Date();
    this._updatedAt = props.updatedAt ?? new Date();
  }

  /**
   * Validates core invariants when creating a Recipe instance.
   * Throws InvalidRecipeDataException if any business rule is violated.
   */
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

  /** Generates a URL-safe slug from the recipe title. */
  private generateSlug(title: string): string {
    return Recipe.slugify(title);
  }

  /**
   * Normalizes arbitrary text (including Vietnamese diacritics like đ/Đ, ơ, ư, â...)
   * into a lowercase hyphenated slug (e.g., "Phở Bò Hà Nội" -> "pho-bo-ha-noi").
   */
  static slugify(value: string): string {
    return value
      .normalize('NFD') // Decompose accented characters into base char + combining marks
      .replace(/[\u0300-\u036f]/g, '') // Strip diacritic marks
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '') // Remove special punctuation
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-'); // Collapse consecutive hyphens
  }

  private normalizeSlug(value: string): string {
    return Recipe.slugify(value);
  }

  /** Trims items, drops empty strings, and removes duplicates (used for categories & tags). */
  private normalizeStringList(items: string[]): string[] {
    return Array.from(new Set(items.map((item) => item.trim()).filter((item) => item.length > 0)));
  }

  /**
   * Ensures every cooking step has a unique stepNumber and stores steps sorted in ascending order.
   */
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

  /** Guard clause preventing mutations or status transitions on a soft-deleted recipe. */
  private ensureNotDeleted(action: string): void {
    if (this.isDeleted()) {
      throw new InvalidRecipeDataException(`Cannot ${action} of a deleted recipe`);
    }
  }

  // ==================== Getters ====================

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

  /** Returns a shallow copy so external callers cannot mutate the internal array directly. */
  get categories(): string[] {
    return [...this._categories];
  }

  /** Returns a shallow copy so external callers cannot mutate the internal array directly. */
  get tags(): string[] {
    return [...this._tags];
  }

  /** Returns a shallow copy of the structured ingredient list. */
  get ingredients(): RecipeIngredient[] {
    return [...this._ingredients];
  }

  /** Returns a shallow copy of the ordered cooking steps. */
  get steps(): RecipeStep[] {
    return [...this._steps];
  }

  get status(): RecipeStatus {
    return this._status;
  }

  get authorId(): string {
    return this._authorId;
  }

  get author(): RecipeAuthorSummary | null {
    return this._author;
  }

  get viewCount(): number {
    return this._viewCount;
  }

  get averageRating(): number {
    return this._averageRating;
  }

  get reviewCount(): number {
    return this._reviewCount;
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

  // ==================== Domain Behaviors ====================

  /**
   * Partially updates recipe metadata (Admin CMS editing).
   * Automatically regenerates the slug when title changes unless an explicit slug is supplied.
   */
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

  /** Replaces the entire ingredient list for this recipe. */
  updateIngredients(ingredients: RecipeIngredient[]): void {
    this.ensureNotDeleted('update ingredients');
    this._ingredients = [...ingredients];
    this._updatedAt = new Date();
  }

  /** Replaces the cooking steps after verifying unique step numbers and sorting them. */
  updateSteps(steps: RecipeStep[]): void {
    this.ensureNotDeleted('update steps');
    this._steps = this.sortAndValidateSteps(steps);
    this._updatedAt = new Date();
  }

  /**
   * Publishes the recipe so it becomes publicly visible to users.
   * Requires at least one ingredient and one cooking step to prevent empty posts.
   */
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

  /** Hides the recipe from public feeds without deleting it. */
  hide(): void {
    this.ensureNotDeleted('hide');
    this._status = RecipeStatus.HIDDEN;
    this._updatedAt = new Date();
  }

  /** Alias for hide() to express archiving intent in CMS workflows. */
  archive(): void {
    this.hide();
  }

  /** Moves the recipe back to DRAFT status for further editing. */
  moveToDraft(): void {
    this.ensureNotDeleted('move to draft');
    this._status = RecipeStatus.DRAFT;
    this._updatedAt = new Date();
  }

  /** Increments total view count (does not alter updatedAt since content did not change). */
  incrementViewCount(): void {
    this._viewCount += 1;
  }

  // ==================== Soft Delete Logic ====================

  /** Marks the recipe as soft-deleted while preserving database references (bookmarks/reviews). */
  softDelete(): void {
    if (this.isDeleted()) {
      return;
    }
    this._status = RecipeStatus.DELETED;
    this._deletedAt = new Date();
    this._updatedAt = new Date();
  }

  /**
   * Restores a soft-deleted recipe back to DRAFT status
   * (safe default so an admin must review before publishing again).
   */
  restore(): void {
    if (!this.isDeleted()) {
      return;
    }
    this._status = RecipeStatus.DRAFT;
    this._deletedAt = null;
    this._updatedAt = new Date();
  }

  /** Checks whether the recipe is currently soft-deleted. */
  isDeleted(): boolean {
    return this._status === RecipeStatus.DELETED || this._deletedAt !== null;
  }

  /** Checks whether the recipe is publicly visible to end users. */
  isPublished(): boolean {
    return this._status === RecipeStatus.PUBLISHED && !this.isDeleted();
  }
}
