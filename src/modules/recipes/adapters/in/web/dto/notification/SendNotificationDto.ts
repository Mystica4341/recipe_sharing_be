import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationType } from '../../../../../domain/enums/notification/NotificationType.js';

export class SendNotificationDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  userId!: string;

  @ApiProperty({
    enum: NotificationType,
    example: NotificationType.RECIPE_PUBLISHED,
  })
  type!: NotificationType;

  @ApiProperty({ example: 'Công thức mới vừa xuất bản!' })
  title!: string;

  @ApiProperty({ example: 'Khám phá ngay công thức Phở Bò Hà Nội chuẩn vị.' })
  message!: string;

  @ApiPropertyOptional({
    example: '987e6543-e21b-12d3-a456-426614174999',
    description: 'ID đối tượng liên quan (recipeId / reviewId) để điều hướng',
    nullable: true,
  })
  referenceId?: string | null;
}
