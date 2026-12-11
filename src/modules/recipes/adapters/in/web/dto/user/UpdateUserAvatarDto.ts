import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserAvatarDto {
  @ApiProperty({
    example: 'https://res.cloudinary.com/demo/image/upload/avatar.jpg',
    description: 'URL ảnh đại diện mới (truyền null để gỡ ảnh đại diện)',
    nullable: true,
  })
  avatarUrl!: string | null;
}
