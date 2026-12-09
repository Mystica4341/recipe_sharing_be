import { Module } from '@nestjs/common';
import { RecipeController } from './adapters/in/web/recipe.controller.js';
import { RecipeService } from './application/recipe.service.js';
import { RECIPE_REPOSITORY_PORT } from './ports/out/recipe-repository.port.js';
import { InMemoryRecipeRepository } from './adapters/out/persistence/in-memory-recipe.repository.js';
import { CREATE_RECIPE_USE_CASE } from './ports/in/recipe/create-recipe.use-case.js';
import { UPDATE_RECIPE_USE_CASE } from './ports/in/recipe/update-recipe.use-case.js';
import { CHANGE_RECIPE_STATUS_USE_CASE } from './ports/in/recipe/change-recipe-status.use-case.js';
import { DELETE_RECIPE_USE_CASE } from './ports/in/recipe/delete-recipe.use-case.js';
import { GET_RECIPE_USE_CASE } from './ports/in/recipe/get-recipe.use-case.js';

@Module({
  controllers: [RecipeController],
  providers: [
    RecipeService,
    { provide: CREATE_RECIPE_USE_CASE, useExisting: RecipeService },
    { provide: UPDATE_RECIPE_USE_CASE, useExisting: RecipeService },
    { provide: CHANGE_RECIPE_STATUS_USE_CASE, useExisting: RecipeService },
    { provide: DELETE_RECIPE_USE_CASE, useExisting: RecipeService },
    { provide: GET_RECIPE_USE_CASE, useExisting: RecipeService },
    {
      provide: RECIPE_REPOSITORY_PORT,
      useClass: InMemoryRecipeRepository,
    },
  ],
  exports: [
    RecipeService,
    CREATE_RECIPE_USE_CASE,
    UPDATE_RECIPE_USE_CASE,
    CHANGE_RECIPE_STATUS_USE_CASE,
    DELETE_RECIPE_USE_CASE,
    GET_RECIPE_USE_CASE,
  ],
})
export class RecipeModule {}
