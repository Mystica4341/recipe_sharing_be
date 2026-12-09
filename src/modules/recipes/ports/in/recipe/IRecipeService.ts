import { ICreateRecipeUseCase } from './ICreateRecipeUseCase.js';
import { IUpdateRecipeUseCase } from './IUpdateRecipeUseCase.js';
import { IChangeRecipeStatusUseCase } from './IChangeRecipeStatusUseCase.js';
import { IDeleteRecipeUseCase } from './IDeleteRecipeUseCase.js';
import { IGetRecipeUseCase } from './IGetRecipeUseCase.js';

export const RECIPE_SERVICE_PORT = Symbol('RECIPE_SERVICE_PORT');

export interface IRecipeService
  extends
    ICreateRecipeUseCase,
    IUpdateRecipeUseCase,
    IChangeRecipeStatusUseCase,
    IDeleteRecipeUseCase,
    IGetRecipeUseCase {}
