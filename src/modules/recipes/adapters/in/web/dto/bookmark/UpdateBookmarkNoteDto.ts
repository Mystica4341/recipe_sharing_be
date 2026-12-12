import { ApiProperty } from '@nestjs/swagger';

export class UpdateBookmarkNoteDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Mã ID của chủ sở hữu bookmark',
  })
  userId!: string;

  @ApiProperty({
    example: 'Thêm 1 chút gừng nướng để nước dùng thơm hơn',
    description: 'Nội dung ghi chú mới (truyền null để xóa ghi chú)',
    nullable: true,
  })
  note!: string | null;
}
