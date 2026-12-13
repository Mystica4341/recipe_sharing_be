import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationType } from '../../../../../domain/enums/notification/NotificationType.js';

export class BroadcastNotificationDto {
  @ApiProperty({
    enum: NotificationType,
    example: NotificationType.SYSTEM_ANNOUNCEMENT,
  })
  type!: NotificationType;

  @ApiProperty({ example: 'Món mới cuối tuần!' })
  title!: string;

  @ApiProperty({ example: 'Bếp trưởng vừa cập nhật bộ sưu tập món lẩu mùa đông.' })
  message!: string;

  @ApiPropertyOptional({
    example: '987e6543-e21b-12d3-a456-426614174999',
    nullable: true,
  })
  referenceId?: string | null;
}
