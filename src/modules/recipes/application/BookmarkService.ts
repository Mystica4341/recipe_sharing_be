import { Inject, Injectable } from '@nestjs/common';
import { CreateBookmarkCommand } from '../ports/in/bookmark/ICreateBookmarkUseCase.js';
import { IBookmarkService } from '../ports/in/bookmark/IBookmarkService.js';
import {
  BOOKMARK_REPOSITORY_PORT,
  type IBookmarkRepository,
} from '../ports/out/bookmark/IBookmarkRepository.js';
import {
  USER_REPOSITORY_PORT,
  type IUserRepository,
} from '../ports/out/user/IUserRepository.js';
import {
  RECIPE_REPOSITORY_PORT,
  type IRecipeRepository,
} from '../ports/out/recipe/IRecipeRepository.js';
import { Bookmark } from '../domain/entities/bookmark/Bookmark.js';
import { BookmarkNotFoundException } from '../domain/exceptions/bookmark/BookmarkNotFoundException.js';
import { BookmarkAlreadyExistsException } from '../domain/exceptions/bookmark/BookmarkAlreadyExistsException.js';
import { BookmarkAccessDeniedException } from '../domain/exceptions/bookmark/BookmarkAccessDeniedException.js';
import { UserNotFoundException } from '../domain/exceptions/user/UserNotFoundException.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/RecipeNotFoundException.js';

@Injectable()
export class BookmarkService implements IBookmarkService {
  constructor(
    @Inject(BOOKMARK_REPOSITORY_PORT)
    private readonly bookmarkRepository: IBookmarkRepository,
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: IUserRepository,
    @Inject(RECIPE_REPOSITORY_PORT)
    private readonly recipeRepository: IRecipeRepository,
  ) {}

  /**
   * Saves a recipe into a user's personal cookbook after validating user, recipe, and uniqueness.
   */
  async create(command: CreateBookmarkCommand): Promise<Bookmark> {
    const bookmark = new Bookmark({
      userId: command.userId,
      recipeId: command.recipeId,
      note: command.note,
    });

    const user = await this.userRepository.findById(bookmark.userId);
    if (!user) {
      throw new UserNotFoundException(bookmark.userId);
    }

    const recipe = await this.recipeRepository.findById(bookmark.recipeId);
    if (!recipe) {
      throw new RecipeNotFoundException(bookmark.recipeId);
    }

    const existing = await this.bookmarkRepository.findByUserAndRecipe(
      bookmark.userId,
      bookmark.recipeId,
    );
    if (existing) {
      throw new BookmarkAlreadyExistsException(bookmark.userId, bookmark.recipeId);
    }

    return await this.bookmarkRepository.save(bookmark);
  }

  /** Retrieves a single bookmark by ID or throws BookmarkNotFoundException. */
  async getById(id: string): Promise<Bookmark> {
    const bookmark = await this.bookmarkRepository.findById(id);
    if (!bookmark) {
      throw new BookmarkNotFoundException(id);
    }
    return bookmark;
  }

  /** Retrieves all bookmarked recipes saved by a user. */
  async getByUserId(userId: string): Promise<Bookmark[]> {
    return await this.bookmarkRepository.findByUserId(userId.trim());
  }

  /** Checks whether a user has already bookmarked a specific recipe. */
  async isBookmarked(userId: string, recipeId: string): Promise<boolean> {
    const existing = await this.bookmarkRepository.findByUserAndRecipe(
      userId.trim(),
      recipeId.trim(),
    );
    return existing !== null;
  }

  /** Counts total bookmarks for a recipe (used for trending/popular analytics). */
  async countByRecipeId(recipeId: string): Promise<number> {
    return await this.bookmarkRepository.countByRecipeId(recipeId.trim());
  }

  /** Updates the personal cooking note on a bookmark (owner only). */
  async updateNote(id: string, userId: string, note: string | null): Promise<Bookmark> {
    const bookmark = await this.getById(id);
    if (!bookmark.belongsTo(userId)) {
      throw new BookmarkAccessDeniedException(id, userId);
    }

    bookmark.updateNote(note);
    return await this.bookmarkRepository.save(bookmark);
  }

  /** Removes a bookmark by ID after verifying ownership. */
  async removeById(id: string, userId: string): Promise<void> {
    const bookmark = await this.getById(id);
    if (!bookmark.belongsTo(userId)) {
      throw new BookmarkAccessDeniedException(id, userId);
    }

    await this.bookmarkRepository.delete(id);
  }

  /** Removes a bookmark by (userId, recipeId) pair (quick toggle unbookmark). */
  async removeByUserAndRecipe(userId: string, recipeId: string): Promise<void> {
    const deleted = await this.bookmarkRepository.deleteByUserAndRecipe(
      userId.trim(),
      recipeId.trim(),
    );
    if (!deleted) {
      throw new BookmarkNotFoundException(`${userId}:${recipeId}`);
    }
  }
}
