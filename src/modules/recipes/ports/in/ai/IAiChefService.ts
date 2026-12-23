import { UserRole } from '../../../domain/enums/user/UserRole.js';

export const AI_CHEF_SERVICE_PORT = Symbol('AI_CHEF_SERVICE_PORT');

export type AiChatLanguage = 'vi' | 'en';
export type AiChatRole = 'user' | 'assistant';
export type AiChefSource = 'gemini' | 'fallback';

export interface AiChatHistoryTurn {
  role: AiChatRole;
  content: string;
}

export interface AskAiChefCommand {
  recipeId: string;
  question: string;
  lang?: AiChatLanguage;
  history?: AiChatHistoryTurn[];
  userId?: string | null;
  userRole?: UserRole | null;
  clientIp?: string | null;
}

export interface AskAiChefResult {
  reply: string;
  model: string;
  source: AiChefSource;
  promptTokens: number;
  completionTokens: number;
  tokensUsed: number;
  remainingQuota: number;
  quotaLimit: number;
  resetAfterSeconds: number;
  createdAt: string;
}

export interface IAiChefService {
  askAboutRecipe(command: AskAiChefCommand): Promise<AskAiChefResult>;
}
