import { ApiProperty } from '@nestjs/swagger';

export class UploadedMediaResponseDto {
  @ApiProperty({
    example: 'https://res.cloudinary.com/demo/image/upload/v1700000000/recipe-sharing/recipes/pho.webp',
    description: 'URL ảnh HTTPS đã tối ưu trên Cloudinary',
  })
  url: string;

  @ApiProperty({
    example: 'recipe-sharing/recipes/abc123',
    description: 'Cloudinary public_id dùng khi cần xóa ảnh',
  })
  publicId: string;

  @ApiProperty({ example: 1200 })
  width: number;

  @ApiProperty({ example: 900 })
  height: number;

  @ApiProperty({ example: 'webp' })
  format: string;

  @ApiProperty({ example: 148230 })
  bytes: number;
}
