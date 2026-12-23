import { Module } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/PrismaService.js';
import { RecipeController } from './adapters/in/web/RecipeController.js';
import { RecipeIngredientController } from './adapters/in/web/RecipeIngredientController.js';
import { RecipeStepController } from './adapters/in/web/RecipeStepController.js';
import { UserController } from './adapters/in/web/UserController.js';
import { CategoryController } from './adapters/in/web/CategoryController.js';
import { TagController } from './adapters/in/web/TagController.js';
import { BookmarkController } from './adapters/in/web/BookmarkController.js';
import { ReviewController } from './adapters/in/web/ReviewController.js';
import { NotificationController } from './adapters/in/web/NotificationController.js';
import { AuthController } from './adapters/in/web/AuthController.js';
import { MediaController } from './adapters/in/web/MediaController.js';
import { IngredientDictionaryController } from './adapters/in/web/IngredientDictionaryController.js';
import { AnalyticsController } from './adapters/in/web/AnalyticsController.js';
import { AiChefController } from './adapters/in/web/AiChefController.js';
import { RecipeService } from './application/RecipeService.js';
import { RecipeIngredientService } from './application/RecipeIngredientService.js';
import { RecipeStepService } from './application/RecipeStepService.js';
import { UserService } from './application/UserService.js';
import { CategoryService } from './application/CategoryService.js';
import { TagService } from './application/TagService.js';
import { BookmarkService } from './application/BookmarkService.js';
import { ReviewService } from './application/ReviewService.js';
import { NotificationService } from './application/NotificationService.js';
import { AuthService } from './application/AuthService.js';
import { MediaService } from './application/MediaService.js';
import { IngredientDictionaryService } from './application/IngredientDictionaryService.js';
import { AnalyticsService } from './application/AnalyticsService.js';
import { AiChefService } from './application/AiChefService.js';
import { PASSWORD_HASHER_PORT } from './ports/out/auth/IPasswordHasher.js';
import { TOKEN_PROVIDER_PORT } from './ports/out/auth/ITokenProvider.js';
import { GOOGLE_TOKEN_VERIFIER_PORT } from './ports/out/auth/IGoogleTokenVerifier.js';
import { AUTH_SERVICE_PORT } from './ports/in/auth/IAuthService.js';
import { MEDIA_SERVICE_PORT } from './ports/in/media/IMediaService.js';
import { MEDIA_STORAGE_PORT } from './ports/out/media/IMediaStorage.js';
import { BcryptPasswordHasher } from './adapters/out/security/BcryptPasswordHasher.js';
import { JwtTokenProvider } from './adapters/out/security/JwtTokenProvider.js';
import { GoogleTokenVerifier } from './adapters/out/security/GoogleTokenVerifier.js';
import { CloudinaryMediaStorage } from './adapters/out/storage/CloudinaryMediaStorage.js';
import { JwtAuthGuard } from '../../shared/auth/JwtAuthGuard.js';
import { OptionalJwtAuthGuard } from '../../shared/auth/OptionalJwtAuthGuard.js';
import { RolesGuard } from '../../shared/auth/RolesGuard.js';
import { RECIPE_REPOSITORY_PORT } from './ports/out/recipe/IRecipeRepository.js';
import { RECIPE_INGREDIENT_REPOSITORY_PORT } from './ports/out/recipe/IRecipeIngredientRepository.js';
import { RECIPE_STEP_REPOSITORY_PORT } from './ports/out/recipe/IRecipeStepRepository.js';
import { USER_REPOSITORY_PORT } from './ports/out/user/IUserRepository.js';
import { CATEGORY_REPOSITORY_PORT } from './ports/out/category/ICategoryRepository.js';
import { TAG_REPOSITORY_PORT } from './ports/out/tag/ITagRepository.js';
import { BOOKMARK_REPOSITORY_PORT } from './ports/out/bookmark/IBookmarkRepository.js';
import { REVIEW_REPOSITORY_PORT } from './ports/out/review/IReviewRepository.js';
import { NOTIFICATION_REPOSITORY_PORT } from './ports/out/notification/INotificationRepository.js';
import { INGREDIENT_DICTIONARY_REPOSITORY_PORT } from './ports/out/ingredient/IIngredientDictionaryRepository.js';
import { ANALYTICS_REPOSITORY_PORT } from './ports/out/analytics/IAnalyticsRepository.js';
import { AI_CHEF_PROVIDER_PORT } from './ports/out/ai/IAiChefProvider.js';
import { AI_TOKEN_LOG_REPOSITORY_PORT } from './ports/out/ai/IAiTokenLogRepository.js';
import { RecipeRepository } from './adapters/out/persistence/RecipeRepository.js';
import { RecipeIngredientRepository } from './adapters/out/persistence/RecipeIngredientRepository.js';
import { RecipeStepRepository } from './adapters/out/persistence/RecipeStepRepository.js';
import { UserRepository } from './adapters/out/persistence/UserRepository.js';
import { CategoryRepository } from './adapters/out/persistence/CategoryRepository.js';
import { TagRepository } from './adapters/out/persistence/TagRepository.js';
import { BookmarkRepository } from './adapters/out/persistence/BookmarkRepository.js';
import { ReviewRepository } from './adapters/out/persistence/ReviewRepository.js';
import { NotificationRepository } from './adapters/out/persistence/NotificationRepository.js';
import { IngredientDictionaryRepository } from './adapters/out/persistence/IngredientDictionaryRepository.js';
import { AnalyticsRepository } from './adapters/out/persistence/AnalyticsRepository.js';
import { AiTokenLogRepository } from './adapters/out/persistence/AiTokenLogRepository.js';
import { GeminiAiChefProvider } from './adapters/out/ai/GeminiAiChefProvider.js';
import { RECIPE_SERVICE_PORT } from './ports/in/recipe/IRecipeService.js';
import { RECIPE_INGREDIENT_SERVICE_PORT } from './ports/in/recipe/IRecipeIngredientService.js';
import { RECIPE_STEP_SERVICE_PORT } from './ports/in/recipe/IRecipeStepService.js';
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
import { TAG_SERVICE_PORT } from './ports/in/tag/ITagService.js';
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
import { INGREDIENT_DICTIONARY_SERVICE_PORT } from './ports/in/ingredient/IIngredientDictionaryService.js';
import { ANALYTICS_SERVICE_PORT } from './ports/in/analytics/IAnalyticsService.js';
import { AI_CHEF_SERVICE_PORT } from './ports/in/ai/IAiChefService.js';

@Module({
  controllers: [
    RecipeController,
    RecipeIngredientController,
    RecipeStepController,
    UserController,
    CategoryController,
    TagController,
    BookmarkController,
    ReviewController,
    NotificationController,
    AuthController,
    MediaController,
    IngredientDictionaryController,
    AnalyticsController,
    AiChefController,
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
      useClass: RecipeRepository,
    },
    RecipeIngredientService,
    { provide: RECIPE_INGREDIENT_SERVICE_PORT, useExisting: RecipeIngredientService },
    {
      provide: RECIPE_INGREDIENT_REPOSITORY_PORT,
      useClass: RecipeIngredientRepository,
    },
    RecipeStepService,
    { provide: RECIPE_STEP_SERVICE_PORT, useExisting: RecipeStepService },
    {
      provide: RECIPE_STEP_REPOSITORY_PORT,
      useClass: RecipeStepRepository,
    },
    UserService,
    { provide: USER_SERVICE_PORT, useExisting: UserService },
    { provide: CREATE_USER_USE_CASE, useExisting: UserService },
    { provide: GET_USER_USE_CASE, useExisting: UserService },
    { provide: UPDATE_USER_USE_CASE, useExisting: UserService },
    { provide: MANAGE_USER_STATUS_USE_CASE, useExisting: UserService },
    {
      provide: USER_REPOSITORY_PORT,
      useClass: UserRepository,
    },
    CategoryService,
    { provide: CATEGORY_SERVICE_PORT, useExisting: CategoryService },
    { provide: CREATE_CATEGORY_USE_CASE, useExisting: CategoryService },
    { provide: GET_CATEGORY_USE_CASE, useExisting: CategoryService },
    { provide: UPDATE_CATEGORY_USE_CASE, useExisting: CategoryService },
    { provide: DELETE_CATEGORY_USE_CASE, useExisting: CategoryService },
    {
      provide: CATEGORY_REPOSITORY_PORT,
      useClass: CategoryRepository,
    },
    TagService,
    { provide: TAG_SERVICE_PORT, useExisting: TagService },
    {
      provide: TAG_REPOSITORY_PORT,
      useClass: TagRepository,
    },
    BookmarkService,
    { provide: BOOKMARK_SERVICE_PORT, useExisting: BookmarkService },
    { provide: CREATE_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    { provide: GET_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    { provide: UPDATE_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    { provide: DELETE_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    {
      provide: BOOKMARK_REPOSITORY_PORT,
      useClass: BookmarkRepository,
    },
    ReviewService,
    { provide: REVIEW_SERVICE_PORT, useExisting: ReviewService },
    { provide: CREATE_REVIEW_USE_CASE, useExisting: ReviewService },
    { provide: GET_REVIEW_USE_CASE, useExisting: ReviewService },
    { provide: UPDATE_REVIEW_USE_CASE, useExisting: ReviewService },
    { provide: MODERATE_REVIEW_USE_CASE, useExisting: ReviewService },
    {
      provide: REVIEW_REPOSITORY_PORT,
      useClass: ReviewRepository,
    },
    NotificationService,
    { provide: NOTIFICATION_SERVICE_PORT, useExisting: NotificationService },
    { provide: SEND_NOTIFICATION_USE_CASE, useExisting: NotificationService },
    { provide: GET_NOTIFICATION_USE_CASE, useExisting: NotificationService },
    { provide: MANAGE_NOTIFICATION_USE_CASE, useExisting: NotificationService },
    {
      provide: NOTIFICATION_REPOSITORY_PORT,
      useClass: NotificationRepository,
    },
    AuthService,
    { provide: AUTH_SERVICE_PORT, useExisting: AuthService },
    { provide: PASSWORD_HASHER_PORT, useClass: BcryptPasswordHasher },
    { provide: TOKEN_PROVIDER_PORT, useClass: JwtTokenProvider },
    { provide: GOOGLE_TOKEN_VERIFIER_PORT, useClass: GoogleTokenVerifier },
    MediaService,
    { provide: MEDIA_SERVICE_PORT, useExisting: MediaService },
    { provide: MEDIA_STORAGE_PORT, useClass: CloudinaryMediaStorage },
    IngredientDictionaryService,
    { provide: INGREDIENT_DICTIONARY_SERVICE_PORT, useExisting: IngredientDictionaryService },
    {
      provide: INGREDIENT_DICTIONARY_REPOSITORY_PORT,
      useClass: IngredientDictionaryRepository,
    },
    AnalyticsService,
    { provide: ANALYTICS_SERVICE_PORT, useExisting: AnalyticsService },
    {
      provide: ANALYTICS_REPOSITORY_PORT,
      useClass: AnalyticsRepository,
    },
    AiChefService,
    { provide: AI_CHEF_SERVICE_PORT, useExisting: AiChefService },
    {
      provide: AI_CHEF_PROVIDER_PORT,
      useClass: GeminiAiChefProvider,
    },
    {
      provide: AI_TOKEN_LOG_REPOSITORY_PORT,
      useClass: AiTokenLogRepository,
    },
    JwtAuthGuard,
    OptionalJwtAuthGuard,
    RolesGuard,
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
    RecipeIngredientService,
    RECIPE_INGREDIENT_SERVICE_PORT,
    RecipeStepService,
    RECIPE_STEP_SERVICE_PORT,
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
    TagService,
    TAG_SERVICE_PORT,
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
    AuthService,
    AUTH_SERVICE_PORT,
    PASSWORD_HASHER_PORT,
    TOKEN_PROVIDER_PORT,
    GOOGLE_TOKEN_VERIFIER_PORT,
    MediaService,
    MEDIA_SERVICE_PORT,
    MEDIA_STORAGE_PORT,
    IngredientDictionaryService,
    INGREDIENT_DICTIONARY_SERVICE_PORT,
    AnalyticsService,
    ANALYTICS_SERVICE_PORT,
    AiChefService,
    AI_CHEF_SERVICE_PORT,
    JwtAuthGuard,
    OptionalJwtAuthGuard,
    RolesGuard,
  ],
})
export class RecipeModule {}
