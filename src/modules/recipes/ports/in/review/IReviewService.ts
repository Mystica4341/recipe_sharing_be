import { ICreateReviewUseCase } from './ICreateReviewUseCase.js';
import { IGetReviewUseCase } from './IGetReviewUseCase.js';
import { IUpdateReviewUseCase } from './IUpdateReviewUseCase.js';
import { IModerateReviewUseCase } from './IModerateReviewUseCase.js';

export const REVIEW_SERVICE_PORT = Symbol('REVIEW_SERVICE_PORT');

export interface IReviewService
  extends
    ICreateReviewUseCase,
    IGetReviewUseCase,
    IUpdateReviewUseCase,
    IModerateReviewUseCase {}
