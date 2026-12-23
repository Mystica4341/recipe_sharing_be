import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import {
  type CreateAiTokenLogInput,
  type IAiTokenLogRepository,
} from '../../../ports/out/ai/IAiTokenLogRepository.js';

@Injectable()
export class AiTokenLogRepository implements IAiTokenLogRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateAiTokenLogInput): Promise<void> {
    await this.prisma.aiTokenLog.create({
      data: {
        userId: input.userId,
        recipeId: input.recipeId,
        model: input.model,
        promptTokens: input.promptTokens,
        completionTokens: input.completionTokens,
        totalTokens: input.totalTokens,
      },
    });
  }
}
