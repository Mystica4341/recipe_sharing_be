import { ApiProperty } from '@nestjs/swagger';

export class MarkAllReadResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  userId!: string;

  @ApiProperty({ example: 3, description: 'Số lượng thông báo đã được đánh dấu là đã đọc' })
  markedCount!: number;
}
