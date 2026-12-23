import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  type AiChatHistoryTurn,
  type AiChatLanguage,
  type AiChatRole,
} from '../../../../../ports/in/ai/IAiChefService.js';

export class AiChatHistoryTurnDto implements AiChatHistoryTurn {
  @ApiProperty({ enum: ['user', 'assistant'], example: 'user' })
  role!: AiChatRole;

  @ApiProperty({ example: 'Món này nấu mất bao lâu?' })
  content!: string;
}

export class AiChatRequestDto {
  @ApiProperty({
    description: 'ID của công thức đang xem',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  recipeId!: string;

  @ApiProperty({
    description: 'Câu hỏi gửi tới Đầu bếp AI (tối đa 600 ký tự)',
    example: 'Mình hết gừng tươi thì thay bằng gì được?',
  })
  question!: string;

  @ApiPropertyOptional({
    enum: ['vi', 'en'],
    default: 'vi',
    description: 'Ngôn ngữ phản hồi',
  })
  lang?: AiChatLanguage;

  @ApiPropertyOptional({
    type: [AiChatHistoryTurnDto],
    description: 'Tối đa 8 lượt hội thoại gần nhất trong phiên',
  })
  history?: AiChatHistoryTurnDto[];
}
