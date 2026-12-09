import { ICreateUserUseCase } from './ICreateUserUseCase.js';
import { IGetUserUseCase } from './IGetUserUseCase.js';
import { IUpdateUserUseCase } from './IUpdateUserUseCase.js';
import { IManageUserStatusUseCase } from './IManageUserStatusUseCase.js';

export const USER_SERVICE_PORT = Symbol('USER_SERVICE_PORT');

export interface IUserService
  extends
    ICreateUserUseCase,
    IGetUserUseCase,
    IUpdateUserUseCase,
    IManageUserStatusUseCase {}
