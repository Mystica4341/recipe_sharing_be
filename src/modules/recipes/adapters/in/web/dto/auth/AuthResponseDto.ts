import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from '../user/UserResponseDto.js';

export class AuthResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'JWT Bearer Access Token',
  })
  accessToken: string;

  @ApiProperty({ type: UserResponseDto, description: 'Thông tin người dùng đã xác thực' })
  user: UserResponseDto;
}
