import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com', description: 'Địa chỉ email duy nhất' })
  email: string;

  @ApiProperty({ example: 'minhanh', description: 'Tên tài khoản duy nhất (tối thiểu 3 ký tự)' })
  username: string;

  @ApiProperty({ example: 'Nguyễn Minh Anh', description: 'Tên hiển thị công khai' })
  displayName: string;

  @ApiProperty({ example: 'Pa$$w0rd', description: 'Mật khẩu (tối thiểu 6 ký tự)' })
  password: string;
}
