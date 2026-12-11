import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserProfileDto {
  @ApiPropertyOptional({
    example: 'Bếp Trưởng Việt',
    description: 'Tên hiển thị mới',
  })
  displayName?: string;

  @ApiPropertyOptional({
    example: 'Chuyên món Việt ba miền',
    description: 'Tiểu sử mới',
    nullable: true,
  })
  bio?: string | null;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/new-avatar.jpg',
    description: 'URL ảnh đại diện mới (Cloudinary)',
    nullable: true,
  })
  avatarUrl?: string | null;

  @ApiPropertyOptional({
    example: '0909888777',
    description: 'Số điện thoại mới',
    nullable: true,
  })
  phoneNumber?: string | null;
}
