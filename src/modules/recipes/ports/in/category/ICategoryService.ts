import { ICreateCategoryUseCase } from './ICreateCategoryUseCase.js';
import { IGetCategoryUseCase } from './IGetCategoryUseCase.js';
import { IUpdateCategoryUseCase } from './IUpdateCategoryUseCase.js';
import { IDeleteCategoryUseCase } from './IDeleteCategoryUseCase.js';

export const CATEGORY_SERVICE_PORT = Symbol('CATEGORY_SERVICE_PORT');

export interface ICategoryService
  extends
    ICreateCategoryUseCase,
    IGetCategoryUseCase,
    IUpdateCategoryUseCase,
    IDeleteCategoryUseCase {}
