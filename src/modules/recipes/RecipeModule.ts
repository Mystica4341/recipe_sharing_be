import { Module } from '@nestjs/common';
import { RecipeController } from './adapters/in/web/RecipeController.js';
import { UserController } from './adapters/in/web/UserController.js';
import { BookmarkController } from './adapters/in/web/BookmarkController.js';
import { RecipeService } from './application/RecipeService.js';
import { UserService } from './application/UserService.js';
import { BookmarkService } from './application/BookmarkService.js';
import { RECIPE_REPOSITORY_PORT } from './ports/out/recipe/IRecipeRepository.js';
import { USER_REPOSITORY_PORT } from './ports/out/user/IUserRepository.js';
import { BOOKMARK_REPOSITORY_PORT } from './ports/out/bookmark/IBookmarkRepository.js';
import { InMemoryRecipeRepository } from './adapters/out/persistence/InMemoryRecipeRepository.js';
import { InMemoryUserRepository } from './adapters/out/persistence/InMemoryUserRepository.js';
import { InMemoryBookmarkRepository } from './adapters/out/persistence/InMemoryBookmarkRepository.js';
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
import { BOOKMARK_SERVICE_PORT } from './ports/in/bookmark/IBookmarkService.js';
import { CREATE_BOOKMARK_USE_CASE } from './ports/in/bookmark/ICreateBookmarkUseCase.js';
import { GET_BOOKMARK_USE_CASE } from './ports/in/bookmark/IGetBookmarkUseCase.js';
import { UPDATE_BOOKMARK_USE_CASE } from './ports/in/bookmark/IUpdateBookmarkUseCase.js';
import { DELETE_BOOKMARK_USE_CASE } from './ports/in/bookmark/IDeleteBookmarkUseCase.js';

@Module({
  controllers: [RecipeController, UserController, BookmarkController],
  providers: [
    RecipeService,
    { provide: RECIPE_SERVICE_PORT, useExisting: RecipeService },
    { provide: CREATE_RECIPE_USE_CASE, useExisting: RecipeService },
    { provide: UPDATE_RECIPE_USE_CASE, useExisting: RecipeService },
    { provide: CHANGE_RECIPE_STATUS_USE_CASE, useExisting: RecipeService },
    { provide: DELETE_RECIPE_USE_CASE, useExisting: RecipeService },
    { provide: GET_RECIPE_USE_CASE, useExisting: RecipeService },
    {
      provide: RECIPE_REPOSITORY_PORT,
      useClass: InMemoryRecipeRepository,
    },
    UserService,
    { provide: USER_SERVICE_PORT, useExisting: UserService },
    { provide: CREATE_USER_USE_CASE, useExisting: UserService },
    { provide: GET_USER_USE_CASE, useExisting: UserService },
    { provide: UPDATE_USER_USE_CASE, useExisting: UserService },
    { provide: MANAGE_USER_STATUS_USE_CASE, useExisting: UserService },
    {
      provide: USER_REPOSITORY_PORT,
      useClass: InMemoryUserRepository,
    },
    BookmarkService,
    { provide: BOOKMARK_SERVICE_PORT, useExisting: BookmarkService },
    { provide: CREATE_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    { provide: GET_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    { provide: UPDATE_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    { provide: DELETE_BOOKMARK_USE_CASE, useExisting: BookmarkService },
    {
      provide: BOOKMARK_REPOSITORY_PORT,
      useClass: InMemoryBookmarkRepository,
    },
  ],
  exports: [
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
    BookmarkService,
    BOOKMARK_SERVICE_PORT,
    CREATE_BOOKMARK_USE_CASE,
    GET_BOOKMARK_USE_CASE,
    UPDATE_BOOKMARK_USE_CASE,
    DELETE_BOOKMARK_USE_CASE,
  ],
})
export class RecipeModule {}
