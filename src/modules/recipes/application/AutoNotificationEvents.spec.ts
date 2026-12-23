import { describe, expect, it, vi } from 'vitest';
import { NotificationType } from '../domain/enums/notification/NotificationType.js';
import { UserRole } from '../domain/enums/user/UserRole.js';
import { Recipe } from '../domain/entities/recipe/Recipe.js';
import { Review } from '../domain/entities/review/Review.js';
import { User } from '../domain/entities/user/User.js';
import { type INotificationService } from '../ports/in/notification/INotificationService.js';
import { type IRecipeRepository } from '../ports/out/recipe/IRecipeRepository.js';
import { type IReviewRepository } from '../ports/out/review/IReviewRepository.js';
import { type IUserRepository } from '../ports/out/user/IUserRepository.js';
import { ReviewService } from './ReviewService.js';
import { UserService } from './UserService.js';

describe('Event-Driven Automatic Notifications', () => {
  it('sends NEW_REVIEW to recipe author and REVIEW_MODERATED on hide/show', async () => {
    const reviewer = new User({
      id: 'user-reviewer',
      email: 'rev@test.dev',
      username: 'reviewer',
      passwordHash: 'hashed_pwd_123',
      displayName: 'Minh Foodie',
    });
    const recipe = new Recipe({
      id: 'recipe-1',
      title: 'Phở Bò Hà Nội',
      description: 'Món phở truyền thống',
      cookingTimeMinutes: 60,
      servings: 4,
      authorId: 'user-author',
      ingredients: [],
      steps: [],
    });

    let storedReview: Review | null = null;
    const reviewRepo: IReviewRepository = {
      save: vi.fn(async (rev: Review) => {
        storedReview = rev;
        return rev;
      }),
      findById: vi.fn(async () => storedReview),
      findByUserAndRecipe: vi.fn(async () => null),
      findByRecipeId: vi.fn(async () => []),
      findByUserId: vi.fn(async () => []),
      getRatingSummaryByRecipeId: vi.fn(async () => ({
        recipeId: 'recipe-1',
        averageRating: 5,
        totalReviews: 1,
      })),
      delete: vi.fn(async () => true),
    };
    const userRepo = {
      findById: vi.fn(async () => reviewer),
    } as unknown as IUserRepository;
    const recipeRepo = {
      findById: vi.fn(async () => recipe),
    } as unknown as IRecipeRepository;

    const send = vi.fn(async () => ({} as never));
    const notifService = { send } as unknown as INotificationService;

    const service = new ReviewService(reviewRepo, userRepo, recipeRepo, notifService);

    const created = await service.create({
      userId: reviewer.id,
      recipeId: recipe.id,
      rating: 5,
      comment: 'Rất ngon!',
    });

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-author',
        type: NotificationType.NEW_REVIEW,
        referenceId: 'recipe-1',
      }),
    );

    await service.hide(created.id);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: reviewer.id,
        type: NotificationType.REVIEW_MODERATED,
        referenceId: 'recipe-1',
      }),
    );

    await service.show(created.id);
    expect(send).toHaveBeenCalledTimes(3);
  });

  it('sends ACCOUNT_STATUS when Admin bans, unbans, or changes a user role', async () => {
    const target = new User({
      id: 'user-1',
      email: 'member@test.dev',
      username: 'member1',
      passwordHash: 'hashed_pwd_123',
      displayName: 'Member One',
      role: UserRole.USER,
    });

    const userRepo = {
      findById: vi.fn(async () => target),
      save: vi.fn(async (u: User) => u),
    } as unknown as IUserRepository;

    const send = vi.fn(async () => ({} as never));
    const notifService = { send } as unknown as INotificationService;

    const service = new UserService(userRepo, notifService);

    await service.changeRole(target.id, UserRole.CHEF);
    await service.ban(target.id);
    await service.unban(target.id);

    expect(send).toHaveBeenCalledTimes(3);
    expect(send).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        userId: target.id,
        type: NotificationType.ACCOUNT_STATUS,
      }),
    );
    expect(send).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        userId: target.id,
        type: NotificationType.ACCOUNT_STATUS,
      }),
    );
    expect(send).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        userId: target.id,
        type: NotificationType.ACCOUNT_STATUS,
      }),
    );
  });
});
