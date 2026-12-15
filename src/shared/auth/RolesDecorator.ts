import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../modules/recipes/domain/enums/user/UserRole.js';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
