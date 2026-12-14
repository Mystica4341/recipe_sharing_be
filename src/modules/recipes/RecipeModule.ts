import { Module } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/PrismaService.js';
import { RecipeController } from './adapters/in/web/RecipeController.js';
import { UserController } from './adapters/in/web/UserController.js';
import { CategoryController } from './adapters/in/web/CategoryController.js';
import { BookmarkController } from './adapters/in/web/BookmarkController.js';
import { ReviewController } from './adapters/in/web/ReviewController.js';
import { NotificationController } from './adapters/in/web/NotificationController.js';
import { RecipeService } from './application/RecipeService.js';
import { UserService } from './application/UserService.js';
import { CategoryService } from './application/CategoryService.js';
import { BookmarkService } from './application/BookmarkService.js';
import { ReviewService } from './application/ReviewService.js';
import { NotificationService } from './application/NotificationService.js';
import { RECIPE_REPOSITORY_PORT } from './ports/out/recipe/IRecipeRepository.js';
import { USER_REPOSITORY_PORT } from './ports/out/user/IUserRepository.js';
import { CATEGORY_REPOSITORY_PORT } from './ports/out/category/ICategoryRepository.js';
import { BOOKMARK_REPOSITORY_PORT } from './ports/out/bookmark/IBookmarkRepository.js';
import { REVIEW_REPOSITORY_PORT } from './ports/out/review/IReviewRepository.js';
import { NOTIFICATION_REPOSITORY_PORT } from './ports/out/notification/INotificationRepository.js';
import { PrismaRecipeRepository } from './adapters/out/persistence/PrismaRecipeRepository.js';
import { PrismaUserRepository } from './adapters/out/persistence/PrismaUserRepository.js';
import { PrismaCategoryRepository } from './adapters/out/persistence/PrismaCategoryRepository.js';
import { PrismaBookmarkRepository } from './adapters/out/persistence/PrismaBookmarkRepository.js';
import { PrismaReviewRepository } from './adapters/out/persistence/PrismaReviewRepository.js';
import { PrismaNotificationRepository } from './adapters/out/persistence/PrismaNotificationRepository.js';
import { RECIPE_SERVICE_PORT } from './ports/in/recipe/IRecipeService.js';
import { CREATE_RECIPE_USE_CASE } from './ports/in/recipe/ICreateRecipeUseCase.js';
import { UPDATE_RECIPE_USE_CASE } from './ports/in/recipe/IUpdateRecipeUseCase.js';
import { CHANGE_RECIPE_STATUS_USE_CASE } from './ports/in/recipe/IChangeRecipeStatusUseCase.js';
import { DELETE_RECIPE_USE_CASE } from './ports/in/recipe/IDeleteRecipeUseCase.js';
import { GET_RECIPE_USE_CASE } from './ports/in/recipe/IGetRecipeUseCase.js';
import { USER_SERVICE_PORT } from './ports/in/user/IUserService.js';
import { CREATE_USER_USE_CASE } from './ports/in/user/ICreateUserUseCase.js';
import { GET_USER_USE_CASE } from './ports/in/user/IGetUserUseCase.js';
import { UPDATE_USER_USE_CASE } from './ports/in/user/IUpdateUserUseCase.js';
import { MANAGE_USER_STATUS_USE_CASE } from './ports/in/user/IManageUserStatusUseCase.js';
import { CATEGORY_SERVICE_PORT } from './ports/in/category/ICategoryService.js';
import { CREATE_CATEGORY_USE_CASE } from './ports/in/category/ICreateCategoryUseCase.js';
import { GET_CATEGORY_USE_CASE } from './ports/in/category/IGetCategoryUseCase.js';
import { UPDATE_CATEGORY_USE_CASE } from './ports/in/category/IUpdateCategoryUseCase.js';
import { DELETE_CATEGORY_USE_CASE } from './ports/in/category/IDeleteCategoryUseCase.js';
import { BOOKMARK_SERVICE_PORT } from './ports/in/bookmark/IBookmarkService.js';
import { CREATE_BOOKMARK_USE_CASE } from './ports/in/bookmark/ICreateBookmarkUseCase.js';
import { GET_BOOKMARK_USE_CASE } from './ports/in/bookmark/IGetBookmarkUseCase.js';
import { UPDATE_BOOKMARK_USE_CASE } from './ports/in/bookmark/IUpdateBookmarkUseCase.js';
import { DELETE_BOOKMARK_USE_CASE } from './ports/in/bookmark/IDeleteBookmarkUseCase.js';
import { REVIEW_SERVICE_PORT } from './ports/in/review/IReviewService.js';
import { CREATE_REVIEW_USE_CASE } from './ports/in/review/ICreateReviewUseCase.js';
import { GET_REVIEW_USE_CASE } from './ports/in/review/IGetReviewUseCase.js';
import { UPDATE_REVIEW_USE_CASE } from './ports/in/review/IUpdateReviewUseCase.js';
import { MODERATE_REVIEW_USE_CASE } from './ports/in/review/IModerateReviewUseCase.js';
import { NOTIFICATION_SERVICE_PORT } from './ports/in/notification/INotificationService.js';
import { SEND_NOTIFICATION_USE_CASE } from './ports/in/notification/ISendNotificationUseCase.js';
import { GET_NOTIFICATION_USE_CASE } from './ports/in/notification/IGetNotificationUseCase.js';
import { MANAGE_NOTIFICATION_USE_CASE } from './ports/in/notification/IManageNotificationUseCase.js';

@Module({
  controllers: [
    RecipeController,
    UserController,
    CategoryController,
    BookmarkController,
    ReviewController,
    NotificationController,
  ],
  providers: [
    PrismaService,
    RecipeService,
    { provide: RECIPE_SERVICE_PORT, useExisting: RecipeService },
    { provide: CREATE_RECIPE_USE_CASE, useExisting: RecipeService },
    { provide: UPDATE_RECIPE_USE_CASE, useExisting: RecipeService },
    { provide: CHANGE_RECIPE_STATUS_USE_CASE, useExisting: RecipeService },
    { provide: DELETE_RECIPE_USE_CASE, useExisting: RecipeService },
    { provide: GET_RECIPE_USE_CASE, useExisting: RecipeService },
    {
      provide: RECIPE_REPOSITORY_PORT,
      useClass: PrismaRecipeRepository,
    },
    UserService,
    { provide: USER_SERVICE_PORT, useExisting: UserService },
    { provide: CREATE_USER_USE_CASE, useExisting: UserService },
    { provide: GET_USER_USE_CASE, useExisting: UserService },
    { provide: UPDATE_USER_USE_CASE, useExisting: UserService },
    { provide: MANAGE_USER_STATUS_USE_CASE, useExisting: UserService },
    {
      provide: USER_REPOSITORY_PORT,
      useClass: PrismaUserRepository,
    },
    CategoryService,
    { provide: CATEGORY_SERVICE_PORT, useExisting: CategoryService },
    { provide: CREATE_CATEGORY_USE_CASE, useExisting: CategoryService },
    { provide: GET_CATEGORY_USE_CASE, useExisting: CategoryService },
    { provide: UPDATE_CATEGORY_USE_CASE, useExisting: CategoryService },
    { provide: DELETE_CATEGORY_USE_CASE, useExisting: CategoryService },
    {
      provide: CATEGORY_REPOSITORY_PORT,
      useClass: PrismaCategoryRepository,
    },
    BookmarkService,
    { provide: BOOKMARK_SERVICE_PORT, useExisting: BookmarkService },
    { provide: CREATE_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    { provide: GET_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    { provide: UPDATE_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    { provide: DELETE_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    {
      provide: BOOKMARK_REPOSITORY_PORT,
      useClass: PrismaBookmarkRepository,
    },
    ReviewService,
    { provide: REVIEW_SERVICE_PORT, useExisting: ReviewService },
    { provide: CREATE_REVIEW_USE_CASE, useExisting: ReviewService },
    { provide: GET_REVIEW_USE_CASE, useExisting: ReviewService },
    { provide: UPDATE_REVIEW_USE_CASE, useExisting: ReviewService },
    { provide: MODERATE_REVIEW_USE_CASE, useExisting: ReviewService },
    {
      provide: REVIEW_REPOSITORY_PORT,
      useClass: PrismaReviewRepository,
    },
    NotificationService,
    { provide: NOTIFICATION_SERVICE_PORT, useExisting: NotificationService },
    { provide: SEND_NOTIFICATION_USE_CASE, useExisting: NotificationService },
    { provide: GET_NOTIFICATION_USE_CASE, useExisting: NotificationService },
    { provide: MANAGE_NOTIFICATION_USE_CASE, useExisting: NotificationService },
    {
      provide: NOTIFICATION_REPOSITORY_PORT,
      useClass: PrismaNotificationRepository,
    },
  ],
  exports: [
    PrismaService,
    RecipeService,
    RECIPE_SERVICE_PORT,
    CREATE_RECIPE_USE_CASE,
    UPDATE_RECIPE_USE_CASE,
    CHANGE_RECIPE_STATUS_USE_CASE,
    DELETE_RECIPE_USE_CASE,
    GET_RECIPE_USE_CASE,
    UserService,
    USER_SERVICE_PORT,
    CREATE_USER_USE_CASE,
    GET_USER_USE_CASE,
    UPDATE_USER_USE_CASE,
    MANAGE_USER_STATUS_USE_CASE,
    CategoryService,
    CATEGORY_SERVICE_PORT,
    CREATE_CATEGORY_USE_CASE,
    GET_CATEGORY_USE_CASE,
    UPDATE_CATEGORY_USE_CASE,
    DELETE_CATEGORY_USE_CASE,
    BookmarkService,
    BOOKMARK_SERVICE_PORT,
    CREATE_BOOKMARK_USE_CASE,
    GET_BOOKMARK_USE_CASE,
    UPDATE_BOOKMARK_USE_CASE,
    DELETE_BOOKMARK_USE_CASE,
    ReviewService,
    REVIEW_SERVICE_PORT,
    CREATE_REVIEW_USE_CASE,
    GET_REVIEW_USE_CASE,
    UPDATE_REVIEW_USE_CASE,
    MODERATE_REVIEW_USE_CASE,
    NotificationService,
    NOTIFICATION_SERVICE_PORT,
    SEND_NOTIFICATION_USE_CASE,
    GET_NOTIFICATION_USE_CASE,
    MANAGE_NOTIFICATION_USE_CASE,
  ],
})
export class RecipeModule {}
