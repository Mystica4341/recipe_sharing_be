import { ICreateBookmarkUseCase } from './ICreateBookmarkUseCase.js';
import { IGetBookmarkUseCase } from './IGetBookmarkUseCase.js';
import { IUpdateBookmarkUseCase } from './IUpdateBookmarkUseCase.js';
import { IDeleteBookmarkUseCase } from './IDeleteBookmarkUseCase.js';

export const BOOKMARK_SERVICE_PORT = Symbol('BOOKMARK_SERVICE_PORT');

export interface IBookmarkService
  extends
    ICreateBookmarkUseCase,
    IGetBookmarkUseCase,
    IUpdateBookmarkUseCase,
    IDeleteBookmarkUseCase {}
