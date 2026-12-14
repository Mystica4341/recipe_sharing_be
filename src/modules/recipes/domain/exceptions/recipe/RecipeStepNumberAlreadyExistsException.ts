export class RecipeStepNumberAlreadyExistsException extends Error {
  constructor(recipeId: string, stepNumber: number) {
    super(`Step number ${stepNumber} already exists for recipe '${recipeId}'.`);
    this.name = 'RecipeStepNumberAlreadyExistsException';
  }
}
