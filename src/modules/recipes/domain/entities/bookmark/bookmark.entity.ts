import { InvalidBookmarkDataException } from '../../exceptions/bookmark/invalid-bookmark-data.exception.js';

export interface BookmarkProperties {
  id?: string;
  userId: string;
  recipeId: string;
  note?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Bookmark {
  private readonly _id: string;
  private readonly _userId: string;
  private readonly _recipeId: string;
  private _note: string | null;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private static readonly MAX_NOTE_LENGTH = 500;

  constructor(props: BookmarkProperties) {
    this.validate(props);

    this._id = props.id ?? crypto.randomUUID();
    this._userId = props.userId.trim();
    this._recipeId = props.recipeId.trim();
    this._note = props.note?.trim() ? props.note.trim() : null;
    this._createdAt = props.createdAt ?? new Date();
    this._updatedAt = props.updatedAt ?? this._createdAt;
  }

  private validate(props: BookmarkProperties): void {
    if (!props.userId || props.userId.trim().length === 0) {
      throw new InvalidBookmarkDataException('User ID cannot be empty');
    }
    if (!props.recipeId || props.recipeId.trim().length === 0) {
      throw new InvalidBookmarkDataException('Recipe ID cannot be empty');
    }
    if (props.note && props.note.trim().length > Bookmark.MAX_NOTE_LENGTH) {
      throw new InvalidBookmarkDataException(
        `Bookmark note cannot exceed ${Bookmark.MAX_NOTE_LENGTH} characters`,
      );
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

  get note(): string | null {
    return this._note;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  // Domain Behaviors
  updateNote(note: string | null): void {
    const trimmed = note?.trim() ?? '';
    if (trimmed.length > Bookmark.MAX_NOTE_LENGTH) {
      throw new InvalidBookmarkDataException(
        `Bookmark note cannot exceed ${Bookmark.MAX_NOTE_LENGTH} characters`,
      );
    }
    this._note = trimmed.length > 0 ? trimmed : null;
    this._updatedAt = new Date();
  }

  belongsTo(userId: string): boolean {
    return this._userId === userId.trim();
  }
}
