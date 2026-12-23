import { Inject, Injectable } from '@nestjs/common';
import { Recipe } from '../domain/entities/recipe/Recipe.js';
import { formatIngredientAmount } from '../domain/utils/IngredientAmount.js';
import { RecipeStatus } from '../domain/enums/recipe/RecipeStatus.js';
import { UserRole } from '../domain/enums/user/UserRole.js';
import { AiChefRateLimitException } from '../domain/exceptions/ai/AiChefRateLimitException.js';
import { InvalidAiChatRequestException } from '../domain/exceptions/ai/InvalidAiChatRequestException.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/RecipeNotFoundException.js';
import {
  type AiChatHistoryTurn,
  type AiChatLanguage,
  type AskAiChefCommand,
  type AskAiChefResult,
  type IAiChefService,
} from '../ports/in/ai/IAiChefService.js';
import {
  AI_CHEF_PROVIDER_PORT,
  type IAiChefProvider,
} from '../ports/out/ai/IAiChefProvider.js';
import {
  AI_TOKEN_LOG_REPOSITORY_PORT,
  type IAiTokenLogRepository,
} from '../ports/out/ai/IAiTokenLogRepository.js';
import {
  RECIPE_REPOSITORY_PORT,
  type IRecipeRepository,
} from '../ports/out/recipe/IRecipeRepository.js';

export const AI_CHEF_GUEST_LIMIT = 5;
export const AI_CHEF_USER_LIMIT = 20;
export const AI_CHEF_WINDOW_MS = 10 * 60 * 1000;
export const AI_CHEF_MAX_QUESTION_LENGTH = 600;
export const AI_CHEF_MAX_HISTORY_TURNS = 8;
export const AI_CHEF_MAX_HISTORY_TURN_LENGTH = 1000;
export const AI_CHEF_MAX_OUTPUT_TOKENS = 700;

@Injectable()
export class AiChefService implements IAiChefService {
  private readonly rateLimitWindows = new Map<string, number[]>();

  constructor(
    @Inject(RECIPE_REPOSITORY_PORT)
    private readonly recipeRepository: IRecipeRepository,
    @Inject(AI_CHEF_PROVIDER_PORT)
    private readonly aiChefProvider: IAiChefProvider,
    @Inject(AI_TOKEN_LOG_REPOSITORY_PORT)
    private readonly aiTokenLogRepository: IAiTokenLogRepository,
  ) {}

  async askAboutRecipe(command: AskAiChefCommand): Promise<AskAiChefResult> {
    const lang: AiChatLanguage = command.lang === 'en' ? 'en' : 'vi';
    const recipeId = command.recipeId?.trim();
    if (!recipeId) {
      throw new InvalidAiChatRequestException(
        lang === 'vi' ? 'Thiếu mã công thức (recipeId).' : 'Recipe ID is required.',
      );
    }

    const question = command.question?.trim() ?? '';
    if (!question) {
      throw new InvalidAiChatRequestException(
        lang === 'vi' ? 'Vui lòng nhập câu hỏi cho Đầu bếp AI.' : 'Please enter a question for AI Chef.',
      );
    }

    if (question.length > AI_CHEF_MAX_QUESTION_LENGTH) {
      throw new InvalidAiChatRequestException(
        lang === 'vi'
          ? `Câu hỏi tối đa ${AI_CHEF_MAX_QUESTION_LENGTH} ký tự để đảm bảo phản hồi nhanh và tiết kiệm token.`
          : `Question must be at most ${AI_CHEF_MAX_QUESTION_LENGTH} characters.`,
      );
    }

    const recipe = await this.recipeRepository.findById(recipeId, false);
    const isPrivileged =
      command.userRole === UserRole.ADMIN || command.userRole === UserRole.CHEF;
    if (!recipe || (recipe.status !== RecipeStatus.PUBLISHED && !isPrivileged)) {
      throw new RecipeNotFoundException(recipeId);
    }

    const quota = this.consumeRateLimit({
      userId: command.userId ?? null,
      clientIp: command.clientIp ?? null,
      lang,
    });

    const sanitizedHistory = this.sanitizeHistory(command.history);
    const systemInstruction = this.buildSystemInstruction(recipe, lang);

    const generation = await this.aiChefProvider.generateReply({
      recipe,
      systemInstruction,
      question,
      history: sanitizedHistory,
      lang,
      maxOutputTokens: AI_CHEF_MAX_OUTPUT_TOKENS,
    });

    await this.aiTokenLogRepository.create({
      userId: command.userId ?? null,
      recipeId: recipe.id,
      model: generation.model,
      promptTokens: generation.promptTokens,
      completionTokens: generation.completionTokens,
      totalTokens: generation.totalTokens,
    });

    return {
      reply: generation.reply,
      model: generation.model,
      source: generation.source,
      promptTokens: generation.promptTokens,
      completionTokens: generation.completionTokens,
      tokensUsed: generation.totalTokens,
      remainingQuota: quota.remainingQuota,
      quotaLimit: quota.quotaLimit,
      resetAfterSeconds: quota.resetAfterSeconds,
      createdAt: new Date().toISOString(),
    };
  }

  private consumeRateLimit(params: {
    userId: string | null;
    clientIp: string | null;
    lang: AiChatLanguage;
  }): { remainingQuota: number; quotaLimit: number; resetAfterSeconds: number } {
    const now = Date.now();
    const isAuthenticated = Boolean(params.userId);
    const quotaLimit = isAuthenticated ? AI_CHEF_USER_LIMIT : AI_CHEF_GUEST_LIMIT;
    const bucketKey = isAuthenticated
      ? `user:${params.userId}`
      : `ip:${(params.clientIp || 'unknown').trim()}`;

    const existing = this.rateLimitWindows.get(bucketKey) ?? [];
    const activeTimestamps = existing.filter((ts) => now - ts < AI_CHEF_WINDOW_MS);

    if (activeTimestamps.length >= quotaLimit) {
      const oldest = activeTimestamps[0] ?? now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + AI_CHEF_WINDOW_MS - now) / 1000),
      );
      this.rateLimitWindows.set(bucketKey, activeTimestamps);
      throw new AiChefRateLimitException({
        retryAfterSeconds,
        quotaLimit,
        lang: params.lang,
      });
    }

    activeTimestamps.push(now);
    this.rateLimitWindows.set(bucketKey, activeTimestamps);

    // Opportunistic cleanup to keep in-memory map bounded
    if (this.rateLimitWindows.size > 500) {
      for (const [key, timestamps] of this.rateLimitWindows.entries()) {
        const fresh = timestamps.filter((ts) => now - ts < AI_CHEF_WINDOW_MS);
        if (fresh.length === 0) {
          this.rateLimitWindows.delete(key);
        } else {
          this.rateLimitWindows.set(key, fresh);
        }
      }
    }

    const oldest = activeTimestamps[0] ?? now;
    const resetAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + AI_CHEF_WINDOW_MS - now) / 1000),
    );

    return {
      remainingQuota: Math.max(0, quotaLimit - activeTimestamps.length),
      quotaLimit,
      resetAfterSeconds,
    };
  }

  private sanitizeHistory(history?: AiChatHistoryTurn[]): AiChatHistoryTurn[] {
    if (!Array.isArray(history) || history.length === 0) {
      return [];
    }

    return history
      .filter(
        (turn): turn is AiChatHistoryTurn =>
          Boolean(turn) &&
          (turn.role === 'user' || turn.role === 'assistant') &&
          typeof turn.content === 'string' &&
          turn.content.trim().length > 0,
      )
      .slice(-AI_CHEF_MAX_HISTORY_TURNS)
      .map((turn) => ({
        role: turn.role,
        content: turn.content.trim().slice(0, AI_CHEF_MAX_HISTORY_TURN_LENGTH),
      }));
  }

  private buildSystemInstruction(recipe: Recipe, lang: AiChatLanguage): string {
    const ingredientsList =
      recipe.ingredients.length > 0
        ? recipe.ingredients
            .map((ing) => `- ${ing.name}: ${formatIngredientAmount(ing.amount)} ${ing.unit}`)
            .join('\n')
        : '- (No ingredients listed)';

    const stepsList =
      recipe.steps.length > 0
        ? [...recipe.steps]
            .sort((a, b) => a.stepNumber - b.stepNumber)
            .map((step) => {
              const label = step.stepLabel ? step.stepLabel : `${step.stepNumber}`;
              return `${label}. ${step.instruction}`;
            })
            .join('\n')
        : '1. (No steps listed)';

    const categories = recipe.categories.join(', ') || 'N/A';
    const tags = recipe.tags.join(', ') || 'N/A';

    const languageDirective =
      lang === 'vi'
        ? 'Trả lời bằng tiếng Việt tự nhiên, ấm áp, ngắn gọn, dễ làm theo trong bếp.'
        : 'Respond in clear, warm, concise English that is easy to follow while cooking.';

    const offTopicRefusal =
      lang === 'vi'
        ? 'Nếu người dùng hỏi chủ đề KHÔNG liên quan đến ẩm thực, nấu ăn, nguyên liệu, dinh dưỡng hoặc công thức đang xem (ví dụ: lập trình, code, toán học, chính trị, tin tức...), hãy từ chối lịch sự trong 1–2 câu và mời họ hỏi về món ăn hiện tại.'
        : 'If the user asks about topics UNRELATED to cooking, food, ingredients, nutrition, or the opened recipe (e.g., programming, math, politics, general trivia), politely refuse in 1-2 sentences and invite them to ask about this recipe instead.';

    return [
      'You are Bếp Nhà AI Chef — a practical, trustworthy culinary assistant embedded on a specific recipe page.',
      languageDirective,
      'STRICT GUARDRAILS:',
      `- Focus strictly on the opened recipe ("${recipe.title}") and closely related culinary, ingredient-substitution, cooking-technique, food-safety, and nutrition questions.`,
      `- ${offTopicRefusal}`,
      '- Never fabricate ingredients or steps that contradict the recipe below unless explicitly proposing an adaptation or substitution.',
      '- Format answers cleanly using short paragraphs, **bold** emphasis, and concise bullet or numbered lists. Keep replies practical and scannable.',
      '',
      'OPENED RECIPE CONTEXT:',
      `Title: ${recipe.title}`,
      `Description: ${recipe.description}`,
      `Servings: ${recipe.servings}`,
      `Cooking Time: ${recipe.cookingTimeMinutes} minutes`,
      `Difficulty: ${recipe.difficulty}`,
      `Region: ${recipe.region ?? 'N/A'}`,
      `Categories: ${categories}`,
      `Tags: ${tags}`,
      '',
      'Ingredients:',
      ingredientsList,
      '',
      'Cooking Steps:',
      stepsList,
    ].join('\n');
  }
}
