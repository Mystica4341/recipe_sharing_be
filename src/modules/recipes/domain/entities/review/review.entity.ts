import { ReviewStatus } from '../../enums/review/review-status.enum.js';
import { InvalidReviewDataException } from '../../exceptions/review/invalid-review-data.exception.js';

export interface ReviewProperties {
  id?: string;
  userId: string;
  recipeId: string;
  rating: number;
  comment?: string | null;
  status?: ReviewStatus;
  deletedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Review {
  private readonly _id: string;
  private readonly _userId: string;
  private readonly _recipeId: string;
  private _rating: number;
  private _comment: string | null;
  private _status: ReviewStatus;
  private _deletedAt: Date | null;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private static readonly MIN_RATING = 1;
  private static readonly MAX_RATING = 5;
  private static readonly MAX_COMMENT_LENGTH = 2000;

  constructor(props: ReviewProperties) {
    this.validate(props);

    this._id = props.id ?? crypto.randomUUID();
    this._userId = props.userId.trim();
    this._recipeId = props.recipeId.trim();
    this._rating = props.rating;
    this._comment = props.comment?.trim() ? props.comment.trim() : null;
    this._status = props.status ?? ReviewStatus.VISIBLE;
    this._deletedAt = props.deletedAt ?? null;
    this._createdAt = props.createdAt ?? new Date();
    this._updatedAt = props.updatedAt ?? this._createdAt;
  }

  private validate(props: ReviewProperties): void {
    if (!props.userId || props.userId.trim().length === 0) {
      throw new InvalidReviewDataException('User ID cannot be empty');
    }
    if (!props.recipeId || props.recipeId.trim().length === 0) {
      throw new InvalidReviewDataException('Recipe ID cannot be empty');
    }
    this.validateRating(props.rating);
    if (props.comment !== undefined && props.comment !== null) {
      this.validateComment(props.comment);
    }
    if (props.status && !Object.values(ReviewStatus).includes(props.status)) {
      throw new InvalidReviewDataException(`Invalid review status: ${props.status}`);
    }
  }

  private validateRating(rating: number): void {
    if (
      !Number.isInteger(rating) ||
      rating < Review.MIN_RATING ||
      rating > Review.MAX_RATING
    ) {
      throw new InvalidReviewDataException(
        `Rating must be an integer between ${Review.MIN_RATING} and ${Review.MAX_RATING}`,
      );
    }
  }

  private validateComment(comment: string): void {
    if (comment.trim().length > Review.MAX_COMMENT_LENGTH) {
      throw new InvalidReviewDataException(
        `Comment cannot exceed ${Review.MAX_COMMENT_LENGTH} characters`,
      );
    }
  }

  private ensureNotDeleted(action: string): void {
    if (this.isDeleted()) {
      throw new InvalidReviewDataException(`Cannot ${action} a deleted review`);
    }
  }

  // Getters
  get id(): string {
    return this._id;
  }

  get userId(): string {
    return this._userId;
  }

  get recipeId(): string {
    return this._recipeId;
  }

  get rating(): number {
    return this._rating;
  }

  get comment(): string | null {
    return this._comment;
  }

  get status(): ReviewStatus {
    return this._status;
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
  update(params: { rating?: number; comment?: string | null }): void {
    this.ensureNotDeleted('update');

    if (params.rating !== undefined) {
      this.validateRating(params.rating);
      this._rating = params.rating;
    }

    if (params.comment !== undefined) {
      if (params.comment !== null) {
        this.validateComment(params.comment);
      }
      const trimmed = params.comment?.trim() ?? '';
      this._comment = trimmed.length > 0 ? trimmed : null;
    }

    this._updatedAt = new Date();
  }

  // Admin moderation
  hide(): void {
    this.ensureNotDeleted('hide');
    this._status = ReviewStatus.HIDDEN;
    this._updatedAt = new Date();
  }

  show(): void {
    this.ensureNotDeleted('show');
    this._status = ReviewStatus.VISIBLE;
    this._updatedAt = new Date();
  }

  // Soft delete
  softDelete(): void {
    if (this.isDeleted()) {
      return;
    }
    this._status = ReviewStatus.DELETED;
    this._deletedAt = new Date();
    this._updatedAt = new Date();
  }

  restore(): void {
    if (!this.isDeleted()) {
      return;
    }
    this._status = ReviewStatus.VISIBLE;
    this._deletedAt = null;
    this._updatedAt = new Date();
  }

  isDeleted(): boolean {
    return this._status === ReviewStatus.DELETED || this._deletedAt !== null;
  }

  isVisible(): boolean {
    return this._status === ReviewStatus.VISIBLE && !this.isDeleted();
  }

  belongsTo(userId: string): boolean {
    return this._userId === userId.trim();
  }
}
