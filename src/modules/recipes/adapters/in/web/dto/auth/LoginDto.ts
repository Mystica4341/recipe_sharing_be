import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    example: 'foodieminh',
    description: 'Email hoặc username của tài khoản',
  })
  identifier: string;

  @ApiProperty({ example: 'Pa$$w0rd', description: 'Mật khẩu tài khoản' })
  password: string;
}
