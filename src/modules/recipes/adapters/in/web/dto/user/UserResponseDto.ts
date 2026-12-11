import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { User } from '../../../../../domain/entities/user/User.js';
import { UserRole } from '../../../../../domain/enums/user/UserRole.js';
import { UserStatus } from '../../../../../domain/enums/user/UserStatus.js';

export class UserResponseDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Mã định danh duy nhất của người dùng',
  })
  id: string;

  @ApiProperty({ example: 'chef.viet@example.com' })
  email: string;

  @ApiProperty({ example: 'chefviet' })
  username: string;

  @ApiProperty({ example: 'Chef Việt' })
  displayName: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/avatar.jpg',
    nullable: true,
  })
  avatarUrl: string | null;

  @ApiPropertyOptional({
    example: 'Đam mê ẩm thực Việt truyền thống',
    nullable: true,
  })
  bio: string | null;

  @ApiPropertyOptional({
    example: '0901234567',
    nullable: true,
  })
  phoneNumber: string | null;

  @ApiProperty({ enum: UserRole, example: UserRole.USER })
  role: UserRole;

  @ApiProperty({ enum: UserStatus, example: UserStatus.ACTIVE })
  status: UserStatus;

  @ApiPropertyOptional({
    example: null,
    description: 'Thời điểm xóa mềm (null nếu chưa xóa)',
    nullable: true,
  })
  deletedAt: string | null;

  @ApiProperty({ example: '2026-12-11T08:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-12-11T08:00:00.000Z' })
  updatedAt: string;

  constructor(user: User) {
    this.id = user.id;
    this.email = user.email;
    this.username = user.username;
    this.displayName = user.displayName;
    this.avatarUrl = user.avatarUrl;
    this.bio = user.bio;
    this.phoneNumber = user.phoneNumber;
    this.role = user.role;
    this.status = user.status;
    this.deletedAt = user.deletedAt ? user.deletedAt.toISOString() : null;
    this.createdAt = user.createdAt.toISOString();
    this.updatedAt = user.updatedAt.toISOString();
  }

  static fromDomain(user: User): UserResponseDto {
    return new UserResponseDto(user);
  }
}
