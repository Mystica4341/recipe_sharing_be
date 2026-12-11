import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../../../../domain/enums/user/UserRole.js';

export class ChangeUserRoleDto {
  @ApiProperty({
    enum: UserRole,
    example: UserRole.CHEF,
    description: 'Vai trò mới của người dùng',
  })
  role!: UserRole;
}
