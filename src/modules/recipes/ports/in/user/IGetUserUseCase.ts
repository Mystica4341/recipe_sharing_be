import { User } from '../../../domain/entities/user/User.js';

export const GET_USER_USE_CASE = Symbol('GET_USER_USE_CASE');

export interface IGetUserUseCase {
  getById(id: string, includeDeleted?: boolean): Promise<User>;
  getByEmail(email: string, includeDeleted?: boolean): Promise<User>;
  getByUsername(username: string, includeDeleted?: boolean): Promise<User>;
  getAll(includeDeleted?: boolean): Promise<User[]>;
}
