import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AI_CHEF_GUEST_LIMIT,
  AI_CHEF_MAX_HISTORY_TURNS,
  AI_CHEF_MAX_QUESTION_LENGTH,
  AI_CHEF_USER_LIMIT,
  AiChefService,
} from './AiChefService.js';
import { GeminiAiChefProvider } from '../adapters/out/ai/GeminiAiChefProvider.js';
import { Recipe } from '../domain/entities/recipe/Recipe.js';
import { RecipeIngredient } from '../domain/entities/recipe/RecipeIngredient.js';
import { RecipeStep } from '../domain/entities/recipe/RecipeStep.js';
import { RecipeDifficulty } from '../domain/enums/recipe/RecipeDifficulty.js';
import { RecipeStatus } from '../domain/enums/recipe/RecipeStatus.js';
import { UserRole } from '../domain/enums/user/UserRole.js';
import { AiChefRateLimitException } from '../domain/exceptions/ai/AiChefRateLimitException.js';
import { InvalidAiChatRequestException } from '../domain/exceptions/ai/InvalidAiChatRequestException.js';
import { RecipeNotFoundException } from '../domain/exceptions/recipe/RecipeNotFoundException.js';
import { type IAiChefProvider } from '../ports/out/ai/IAiChefProvider.js';
import { type IAiTokenLogRepository } from '../ports/out/ai/IAiTokenLogRepository.js';
import { type IRecipeRepository } from '../ports/out/recipe/IRecipeRepository.js';

function createSampleRecipe(status: RecipeStatus = RecipeStatus.PUBLISHED): Recipe {
  return new Recipe({
    id: 'recipe-1',
    title: 'Phở Bò Hà Nội',
    slug: 'pho-bo-ha-noi',
    description: 'Nước dùng xương bò trong ngọt thanh ăn kèm bánh phở mềm.',
    cookingTimeMinutes: 90,
    difficulty: RecipeDifficulty.MEDIUM,
    servings: 4,
    region: 'Northern Vietnam',
    categories: ['Món Nước'],
    tags: ['Bò', 'Ăn Sáng'],
    ingredients: [
      new RecipeIngredient({ name: 'Xương ống bò', amount: 1000, unit: 'g' }),
      new RecipeIngredient({ name: 'Gừng tươi', amount: 50, unit: 'g' }),
    ],
    steps: [
      new RecipeStep({ stepNumber: 1, stepLabel: '1', instruction: 'Chần sơ xương bò với muối.' }),
      new RecipeStep({ stepNumber: 2, stepLabel: '2', instruction: 'Nướng gừng và hành tây rồi ninh 60 phút.' }),
    ],
    status,
    authorId: 'author-1',
  });
}

function createMocks(recipe: Recipe | null = createSampleRecipe()) {
  const findById = vi.fn().mockResolvedValue(recipe);
  const recipeRepository = {
    findById,
    save: vi.fn(),
    findBySlug: vi.fn(),
    findAll: vi.fn(),
    search: vi.fn(),
    delete: vi.fn(),
  } as unknown as IRecipeRepository;

  const generateReply = vi.fn().mockResolvedValue({
    reply: 'Bạn có thể dùng **bột gừng** với tỷ lệ 1/3 nhé!',
    model: 'gemini-2.5-flash',
    source: 'gemini' as const,
    promptTokens: 280,
    completionTokens: 90,
    totalTokens: 370,
  });
  const aiChefProvider: IAiChefProvider = { generateReply };

  const createLog = vi.fn().mockResolvedValue(undefined);
  const aiTokenLogRepository: IAiTokenLogRepository = { create: createLog };

  const service = new AiChefService(recipeRepository, aiChefProvider, aiTokenLogRepository);
  return { service, findById, generateReply, createLog };
}

describe('AiChefService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('embeds recipe context, trims history to 8 turns, persists AiTokenLog, and returns quota', async () => {
    const { service, generateReply, createLog } = createMocks();

    const longHistory = Array.from({ length: 12 }, (_, idx) => ({
      role: idx % 2 === 0 ? ('user' as const) : ('assistant' as const),
      content: `Turn ${idx + 1}`,
    }));

    const result = await service.askAboutRecipe({
      recipeId: 'recipe-1',
      question: 'Hết gừng tươi thay bằng gì?',
      lang: 'vi',
      history: longHistory,
      userId: 'user-1',
      userRole: UserRole.USER,
      clientIp: '127.0.0.1',
    });

    expect(result.reply).toContain('bột gừng');
    expect(result.model).toBe('gemini-2.5-flash');
    expect(result.source).toBe('gemini');
    expect(result.tokensUsed).toBe(370);
    expect(result.quotaLimit).toBe(AI_CHEF_USER_LIMIT);
    expect(result.remainingQuota).toBe(AI_CHEF_USER_LIMIT - 1);

    const providerCall = generateReply.mock.calls[0]?.[0] as {
      systemInstruction: string;
      history: Array<{ content: string }>;
    };
    expect(providerCall.systemInstruction).toContain('Phở Bò Hà Nội');
    expect(providerCall.systemInstruction).toContain('Xương ống bò: 1000 g');
    expect(providerCall.systemInstruction).toContain('STRICT GUARDRAILS');
    expect(providerCall.history).toHaveLength(AI_CHEF_MAX_HISTORY_TURNS);
    expect(providerCall.history[0]?.content).toBe('Turn 5');

    expect(createLog).toHaveBeenCalledWith({
      userId: 'user-1',
      recipeId: 'recipe-1',
      model: 'gemini-2.5-flash',
      promptTokens: 280,
      completionTokens: 90,
      totalTokens: 370,
    });
  });

  it('rejects empty questions and questions exceeding 600 characters', async () => {
    const { service } = createMocks();

    await expect(
      service.askAboutRecipe({ recipeId: 'recipe-1', question: '   ', lang: 'vi' }),
    ).rejects.toThrow(InvalidAiChatRequestException);

    await expect(
      service.askAboutRecipe({
        recipeId: 'recipe-1',
        question: 'a'.repeat(AI_CHEF_MAX_QUESTION_LENGTH + 1),
        lang: 'en',
      }),
    ).rejects.toThrow(InvalidAiChatRequestException);
  });

  it('blocks access to unpublished recipes for guests but allows admins', async () => {
    const { service } = createMocks(createSampleRecipe(RecipeStatus.DRAFT));

    await expect(
      service.askAboutRecipe({
        recipeId: 'recipe-1',
        question: 'Món này nấu sao?',
        clientIp: '10.0.0.1',
      }),
    ).rejects.toThrow(RecipeNotFoundException);

    const adminResult = await service.askAboutRecipe({
      recipeId: 'recipe-1',
      question: 'Món này nấu sao?',
      userId: 'admin-1',
      userRole: UserRole.ADMIN,
    });
    expect(adminResult.model).toBe('gemini-2.5-flash');
  });

  it('enforces Guest (5/10m) and User (20/10m) sliding-window rate limits', async () => {
    const { service } = createMocks();

    for (let i = 0; i < AI_CHEF_GUEST_LIMIT; i += 1) {
      const res = await service.askAboutRecipe({
        recipeId: 'recipe-1',
        question: `Câu hỏi khách #${i + 1}`,
        clientIp: '192.168.1.99',
      });
      expect(res.remainingQuota).toBe(AI_CHEF_GUEST_LIMIT - (i + 1));
    }

    await expect(
      service.askAboutRecipe({
        recipeId: 'recipe-1',
        question: 'Câu hỏi thứ 6 bị chặn',
        clientIp: '192.168.1.99',
      }),
    ).rejects.toThrow(AiChefRateLimitException);

    // Authenticated user has a separate 20-request bucket
    const userRes = await service.askAboutRecipe({
      recipeId: 'recipe-1',
      question: 'User hỏi đầu tiên',
      userId: 'user-42',
      userRole: UserRole.USER,
      clientIp: '192.168.1.99',
    });
    expect(userRes.quotaLimit).toBe(AI_CHEF_USER_LIMIT);
    expect(userRes.remainingQuota).toBe(AI_CHEF_USER_LIMIT - 1);
  });
});

describe('GeminiAiChefProvider (graceful fallback without GEMINI_API_KEY)', () => {
  const originalKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it('returns recipe-aware fallback answers and refuses off-topic prompts when key is unset', async () => {
    delete process.env.GEMINI_API_KEY;
    const provider = new GeminiAiChefProvider();
    const recipe = createSampleRecipe();

    const cookingRes = await provider.generateReply({
      recipe,
      systemInstruction: 'System prompt',
      question: 'Nếu lỡ nấu hơi mặn thì chữa sao?',
      history: [],
      lang: 'vi',
      maxOutputTokens: 700,
    });
    expect(cookingRes.source).toBe('fallback');
    expect(cookingRes.model).toBe('local-fallback');
    expect(cookingRes.reply).toContain('Phở Bò Hà Nội');
    expect(cookingRes.totalTokens).toBeGreaterThan(0);

    const offTopicRes = await provider.generateReply({
      recipe,
      systemInstruction: 'System prompt',
      question: 'Viết hộ mình thuật toán sort bằng Python',
      history: [],
      lang: 'vi',
      maxOutputTokens: 700,
    });
    expect(offTopicRes.source).toBe('fallback');
    expect(offTopicRes.reply).toContain('chỉ hỗ trợ các câu hỏi về nấu ăn');
  });
});
