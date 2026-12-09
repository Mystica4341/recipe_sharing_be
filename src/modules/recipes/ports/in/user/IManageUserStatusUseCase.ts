import { User } from '../../../domain/entities/user/User.js';

export const MANAGE_USER_STATUS_USE_CASE = Symbol('MANAGE_USER_STATUS_USE_CASE');

export interface IManageUserStatusUseCase {
  ban(id: string): Promise<User>;
  unban(id: string): Promise<User>;
  softDelete(id: string): Promise<User>;
  restore(id: string): Promise<User>;
}
