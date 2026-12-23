import { ApiProperty } from '@nestjs/swagger';
import {
  type AiChefSource,
  type AskAiChefResult,
} from '../../../../../ports/in/ai/IAiChefService.js';

export class AiChatResponseDto implements AskAiChefResult {
  @ApiProperty({ description: 'Nội dung trả lời dạng Markdown từ AI Chef' })
  reply!: string;

  @ApiProperty({ example: 'gemini-3.5-flash-lite' })
  model!: string;

  @ApiProperty({ enum: ['gemini', 'fallback'], example: 'gemini' })
  source!: AiChefSource;

  @ApiProperty({ example: 320 })
  promptTokens!: number;

  @ApiProperty({ example: 145 })
  completionTokens!: number;

  @ApiProperty({ example: 465 })
  tokensUsed!: number;

  @ApiProperty({ example: 4, description: 'Số lượt hỏi còn lại trong cửa sổ 10 phút' })
  remainingQuota!: number;

  @ApiProperty({ example: 5, description: 'Tổng giới hạn lượt hỏi trong cửa sổ 10 phút' })
  quotaLimit!: number;

  @ApiProperty({ example: 580, description: 'Số giây cho đến khi làm mới hạn mức' })
  resetAfterSeconds!: number;

  @ApiProperty({ example: '2026-12-23T08:45:00.000Z' })
  createdAt!: string;
}
