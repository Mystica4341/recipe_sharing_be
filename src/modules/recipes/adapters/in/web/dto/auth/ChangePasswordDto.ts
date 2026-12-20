import { ApiProperty } from '@nestjs/swagger';

export class ChangePasswordDto {
  @ApiProperty({ example: 'Pa$$w0rd', description: 'Mật khẩu hiện tại' })
  currentPassword: string;

  @ApiProperty({ example: 'NewPa$$w0rd', description: 'Mật khẩu mới (tối thiểu 6 ký tự)' })
  newPassword: string;
}
