import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '../../../../../domain/enums/user/UserRole.js';

export class CreateUserDto {
  @ApiProperty({
    example: 'chef.viet@example.com',
    description: 'Địa chỉ email duy nhất của người dùng',
  })
  email!: string;

  @ApiProperty({
    example: 'chefviet',
    description: 'Tên tài khoản duy nhất (tối thiểu 3 ký tự)',
  })
  username!: string;

  @ApiProperty({
    example: 'hashed_password_placeholder',
    description: 'Chuỗi mật khẩu đã được mã hóa (hash)',
  })
  passwordHash!: string;

  @ApiProperty({
    example: 'Chef Việt',
    description: 'Tên hiển thị công khai',
  })
  displayName!: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/avatar.jpg',
    description: 'URL ảnh đại diện (Cloudinary)',
    nullable: true,
  })
  avatarUrl?: string | null;

  @ApiPropertyOptional({
    example: 'Đam mê ẩm thực Việt truyền thống',
    description: 'Tiểu sử ngắn của người dùng',
    nullable: true,
  })
  bio?: string | null;

  @ApiPropertyOptional({
    example: '0901234567',
    description: 'Số điện thoại liên hệ',
    nullable: true,
  })
  phoneNumber?: string | null;

  @ApiPropertyOptional({
    enum: UserRole,
    example: UserRole.USER,
    description: 'Vai trò phân quyền (mặc định: USER)',
  })
  role?: UserRole;
}
