import { Injectable } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import { AiChefProviderException } from '../../../domain/exceptions/ai/AiChefProviderException.js';
import { formatIngredientAmount } from '../../../domain/utils/IngredientAmount.js';
import {
  type AiChefGenerationInput,
  type AiChefGenerationResult,
  type IAiChefProvider,
} from '../../../ports/out/ai/IAiChefProvider.js';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

const OFF_TOPIC_PATTERNS = [
  /\b(javascript|typescript|python|react|nestjs|sql|html|css|docker|kubernetes|algorithm|leetcode)\b/i,
  /\b(code|lập trình|viết hàm|debug|thuật toán|giải phương trình|tích phân|đạo hàm)\b/i,
  /\b(chính trị|bầu cử|chứng khoán|bitcoin|crypto|forex)\b/i,
];

@Injectable()
export class GeminiAiChefProvider implements IAiChefProvider {
  async generateReply(input: AiChefGenerationInput): Promise<AiChefGenerationResult> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return this.generateFallbackReply(input);
    }

    const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

    try {
      const ai = new GoogleGenAI({ apiKey });
      const contents = [
        ...input.history.map((turn) => ({
          role: turn.role === 'assistant' ? ('model' as const) : ('user' as const),
          parts: [{ text: turn.content }],
        })),
        {
          role: 'user' as const,
          parts: [{ text: input.question }],
        },
      ];

      const requestPayload = {
        model,
        contents,
        config: {
          systemInstruction: input.systemInstruction,
          maxOutputTokens: input.maxOutputTokens,
          temperature: 0.6,
        },
      };

      const response = await this.callWithTransientRetry(() =>
        ai.models.generateContent(requestPayload),
      );

      const replyText = response.text?.trim();
      if (!replyText) {
        throw new AiChefProviderException(
          input.lang === 'vi'
            ? 'Đầu bếp AI chưa thể tạo câu trả lời lúc này. Vui lòng thử diễn đạt lại câu hỏi.'
            : 'AI Chef could not generate a response right now. Please try rephrasing your question.',
        );
      }

      const usage = response.usageMetadata;
      const promptTokens =
        usage?.promptTokenCount ?? this.estimateTokens(input.systemInstruction + input.question);
      const completionTokens = usage?.candidatesTokenCount ?? this.estimateTokens(replyText);
      const totalTokens = usage?.totalTokenCount ?? promptTokens + completionTokens;

      return {
        reply: replyText,
        model,
        source: 'gemini',
        promptTokens,
        completionTokens,
        totalTokens,
      };
    } catch (error) {
      if (error instanceof AiChefProviderException) {
        throw error;
      }
      throw this.mapProviderError(error, input.lang);
    }
  }

  private async callWithTransientRetry<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error);
      const lower = raw.toLowerCase();
      const isTransient =
        lower.includes('503') ||
        lower.includes('500') ||
        lower.includes('unavailable') ||
        lower.includes('overloaded') ||
        lower.includes('fetch failed') ||
        lower.includes('econnreset');
      if (!isTransient) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 700));
      return await fn();
    }
  }

  private mapProviderError(error: unknown, lang: 'vi' | 'en'): AiChefProviderException {
    const raw = error instanceof Error ? error.message : String(error);
    const lower = raw.toLowerCase();

    if (lower.includes('api key') || lower.includes('401') || lower.includes('403')) {
      return new AiChefProviderException(
        lang === 'vi'
          ? 'GEMINI_API_KEY không hợp lệ hoặc chưa được cấp quyền. Vui lòng kiểm tra cấu hình máy chủ.'
          : 'GEMINI_API_KEY is invalid or unauthorized. Please check server configuration.',
      );
    }

    if (lower.includes('429') || lower.includes('quota') || lower.includes('resource_exhausted')) {
      return new AiChefProviderException(
        lang === 'vi'
          ? 'Hệ thống AI Gemini tạm thời hết hạn mức (quota). Vui lòng thử lại sau ít phút.'
          : 'Gemini AI quota is temporarily exhausted. Please try again in a few minutes.',
      );
    }

    if (lower.includes('404') || lower.includes('not_found') || lower.includes('no longer available')) {
      return new AiChefProviderException(
        lang === 'vi'
          ? 'Model Gemini cấu hình hiện không khả dụng. Vui lòng cập nhật GEMINI_MODEL (ví dụ: gemini-3.5-flash-lite).'
          : 'Configured Gemini model is unavailable. Please update GEMINI_MODEL (e.g. gemini-3.5-flash-lite).',
      );
    }

    return new AiChefProviderException(
      lang === 'vi'
        ? 'Không thể kết nối tới Google Gemini lúc này. Vui lòng thử lại sau.'
        : 'Unable to reach Google Gemini right now. Please try again shortly.',
    );
  }

  private generateFallbackReply(input: AiChefGenerationInput): AiChefGenerationResult {
    const { recipe, question, lang } = input;
    const q = question.toLowerCase();

    let reply: string;

    if (OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(question))) {
      reply =
        lang === 'vi'
          ? `Mình là **Đầu bếp AI của Bếp Nhà**, chỉ hỗ trợ các câu hỏi về nấu ăn, nguyên liệu và công thức **"${recipe.title}"**. Bạn cần tư vấn thay thế nguyên liệu hay mẹo nấu món này cứ hỏi mình nhé!`
          : `I'm **Bếp Nhà AI Chef** and can only help with cooking, ingredients, nutrition, and **"${recipe.title}"**. Feel free to ask about substitutions, cooking steps, or troubleshooting this dish!`;
    } else {
      const ingredientNames =
        recipe.ingredients
          .map((i) => `${i.name} (${formatIngredientAmount(i.amount)} ${i.unit})`)
          .join(', ') || '—';
      const firstIngredient = recipe.ingredients[0]?.name ?? recipe.title;
      const perServingKcal = Math.round(
        Math.max(
          180,
          (recipe.ingredients.length * 145 + recipe.cookingTimeMinutes * 3) /
            Math.max(1, recipe.servings),
        ),
      );

      if (
        q.includes('thay thế') ||
        q.includes('substitut') ||
        q.includes('hết') ||
        q.includes('replace') ||
        q.includes('thiếu')
      ) {
        reply =
          lang === 'vi'
            ? `Gợi ý thay thế nguyên liệu cho **${recipe.title}** (${ingredientNames}):\n- **Gia vị tươi** (gừng, hành, tỏi): có thể thay bằng bột khô với tỷ lệ **1/3**.\n- **Nước dùng xương**: nấu nhanh bằng nấm hương khô + củ cải trắng ninh 25 phút để lấy vị ngọt thanh.\n- **Chất béo / kem béo**: sữa tươi nguyên kem đánh cùng 1 thìa bơ lạt là phương án gần vị nhất.`
            : `Ingredient swap ideas for **${recipe.title}** (${ingredientNames}):\n- **Fresh aromatics** (ginger, garlic, shallots): use **1/3** the amount in dried form.\n- **Bone stock**: simmer dried shiitake mushrooms and daikon for 25 minutes for clean umami.\n- **Cream / dairy**: whisk whole milk with 1 tbsp melted unsalted butter for similar richness.`;
      } else if (
        q.includes('mặn') ||
        q.includes('ngọt') ||
        q.includes('nhạt') ||
        q.includes('chữa') ||
        q.includes('salty') ||
        q.includes('fix')
      ) {
        reply =
          lang === 'vi'
            ? `Mẹo chữa cháy nhanh cho **${recipe.title}**:\n1. **Nếu lỡ tay hơi mặn**: thả 2–3 lát khoai tây sống hoặc củ cải trắng đun nhỏ lửa 8 phút rồi vớt ra, thêm chút nước ấm và cân bằng bằng 1/2 thìa đường phèn hoặc vài giọt chanh.\n2. **Nếu hơi ngọt**: thêm vài giọt nước cốt chanh hoặc chút muối hạt, tránh cho thêm nhiều nước mắm làm gắt mùi.`
            : `Quick rescue tips for **${recipe.title}**:\n1. **Too salty**: gently simmer 2–3 slices of raw potato or daikon for 8 minutes, then discard; dilute slightly with warm water and brighten with lime.\n2. **Too sweet**: balance with acid (lime juice or rice vinegar) and a tiny pinch of salt.`;
      } else if (q.includes('khét') || q.includes('cháy') || q.includes('burn')) {
        reply =
          lang === 'vi'
            ? `Để nấu **${recipe.title}** (${recipe.cookingTimeMinutes} phút) không bị khét:\n- Làm nóng chảo/nồi trước khi cho dầu, sau đó **hạ lửa vừa-nhỏ** khi phi thơm gia vị.\n- Trong ${recipe.steps.length} bước nấu, khuấy nhẹ đáy nồi mỗi 5–7 phút và thêm 1–2 thìa nước nóng nếu thấy sốt/nước rút nhanh.`
            : `To cook **${recipe.title}** (${recipe.cookingTimeMinutes} mins) without scorching:\n- Preheat the pan before adding oil, then drop to **medium-low** once aromatics go in.\n- Across the ${recipe.steps.length} steps, stir the bottom every 5–7 minutes and splash in 1–2 tbsp hot water if liquid reduces too fast.`;
      } else if (q.includes('calo') || q.includes('calori') || q.includes('dinh dưỡng')) {
        reply =
          lang === 'vi'
            ? `Ước tính dinh dưỡng cho **${recipe.title}** (${recipe.servings} khẩu phần):\n- **Năng lượng**: khoảng **~${perServingKcal} kcal / phần**.\n- **Thời gian nấu**: ${recipe.cookingTimeMinutes} phút.\n- **Mẹo ăn nhẹ hơn**: giảm ~30% lượng dầu ăn hoặc tinh bột và tăng thêm rau xanh/rau thơm ăn kèm.`
            : `Estimated nutrition for **${recipe.title}** (${recipe.servings} servings):\n- **Calories**: roughly **~${perServingKcal} kcal per serving**.\n- **Cook time**: ${recipe.cookingTimeMinutes} mins.\n- **Lighter version**: cut added oil or starches by ~30% and double up on fresh greens.`;
      } else if (q.includes('chay') || q.includes('vegan') || q.includes('vegetarian')) {
        reply =
          lang === 'vi'
            ? `Biến tấu **${recipe.title}** sang phiên bản chay:\n- Thay đạm động vật bằng **đậu hũ chiên giòn**, **nấm đùi gà áp chảo** hoặc tàu hũ ky.\n- Thay nước mắm thường bằng **nước mắm chay** (nấu từ dứa) hoặc nước tương lên men tự nhiên.\n- Ninh nước dùng từ củ cải trắng, bắp Mỹ và nấm hương để giữ độ ngọt thanh.`
            : `Plant-based adaptation for **${recipe.title}**:\n- Swap animal protein for **crispy tofu**, **seared king oyster mushrooms**, or yuba.\n- Replace fish sauce with **vegan pineapple fish sauce** or naturally brewed soy sauce.\n- Build broth depth with charred onion, sweet corn, daikon, and dried shiitake.`;
      } else if (q.includes('bước') || q.includes('step') || q.includes('cách làm')) {
        const previewSteps = [...recipe.steps]
          .sort((a, b) => a.stepNumber - b.stepNumber)
          .slice(0, 3)
          .map((s) => `${s.stepLabel ?? s.stepNumber}. ${s.instruction}`)
          .join('\n');
        reply =
          lang === 'vi'
            ? `Tóm tắt nhanh các bước đầu của **${recipe.title}** (${recipe.steps.length} bước, ${recipe.cookingTimeMinutes} phút):\n${previewSteps || 'Xem danh sách bước ở cột bên cạnh.'}\n\nBạn đang vướng ở bước số mấy để mình hướng dẫn kỹ hơn?`
            : `Quick summary of **${recipe.title}** (${recipe.steps.length} steps, ${recipe.cookingTimeMinutes} mins):\n${previewSteps || 'Check the step checklist on the page.'}\n\nWhich step would you like me to explain in detail?`;
      } else {
        reply =
          lang === 'vi'
            ? `Mình đang xem công thức **${recipe.title}** (${recipe.servings} phần · ${recipe.cookingTimeMinutes} phút · ${recipe.ingredients.length} nguyên liệu · ${recipe.steps.length} bước).\n\nBạn có thể hỏi cụ thể hơn về:\n- **Thay thế nguyên liệu** (ví dụ thay *${firstIngredient}*)\n- **Chữa cháy lúc nấu** (quá mặn, khét, sốt chưa sánh)\n- **Ước tính calo** hoặc cách biến tấu chay / ít béo`
            : `I'm looking at **${recipe.title}** (${recipe.servings} servings · ${recipe.cookingTimeMinutes} mins · ${recipe.ingredients.length} ingredients · ${recipe.steps.length} steps).\n\nFeel free to ask about:\n- **Ingredient substitutions** (e.g. swapping *${firstIngredient}*)\n- **Cooking troubleshooting** (too salty, scorching, texture)\n- **Calorie estimates** or vegan / lighter adaptations`;
      }
    }

    const promptTokens = this.estimateTokens(input.systemInstruction + input.question);
    const completionTokens = this.estimateTokens(reply);

    return {
      reply,
      model: 'local-fallback',
      source: 'fallback',
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
    };
  }

  private estimateTokens(text: string): number {
    return Math.max(1, Math.ceil(text.trim().length / 4));
  }
}
