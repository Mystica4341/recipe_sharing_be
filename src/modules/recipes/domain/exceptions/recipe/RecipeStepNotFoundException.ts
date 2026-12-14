export class RecipeStepNotFoundException extends Error {
  constructor(id: string) {
    super(`Recipe step '${id}' was not found.`);
    this.name = 'RecipeStepNotFoundException';
  }
}
